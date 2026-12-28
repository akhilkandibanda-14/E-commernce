// Runs two production servers against one real MongoDB, the way a serverless host does.
// Skipped unless TEST_MONGODB_URI points to a MongoDB server that may be written to, e.g.
//   TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm test
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import mongoose from "mongoose";

const SERVER = process.env.TEST_MONGODB_URI;
const DB_NAME = `gw_test_${Date.now()}`;
const PASSWORD = "a-long-local-test-password";
const PORTS = [5311, 5312];
const [A, B] = PORTS.map((p) => `http://127.0.0.1:${p}`);
const skip = SERVER ? false : "TEST_MONGODB_URI is not set";
const seed = (name) => JSON.parse(fs.readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), "utf8"));
const servers = [];
let db;
let admin;

const start = (port) => {
  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: new URL("..", import.meta.url),
    env: {
      ...process.env,
      NODE_ENV: "production",
      VERCEL: "1",
      PORT: String(port),
      MONGODB_URI: `${SERVER.replace(/\/$/, "")}/${DB_NAME}`,
      JWT_SECRET: "local-test-secret-that-is-long-enough-123",
      ADMIN_PASSWORD: PASSWORD,
      CLERK_SECRET_KEY: "",
      SMTP_HOST: "",
      SMTP_USER: "",
      SMTP_PASS: "",
    },
    stdio: "ignore",
  });
  servers.push(child);
  return child;
};

const ready = async (base) => {
  for (let i = 0; i < 100; i += 1) {
    const health = await fetch(`${base}/api/health`).then((r) => r.json()).catch(() => null);
    if (health?.mongodb === "connected") return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`${base} did not start`);
};

let caller = 0;
const call = async (base, method, path, body, token) => {
  caller += 1; // A new address each time, so the rate limits do not get in the way.
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": `10.0.${caller >> 8}.${caller & 255}`,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};

before(async () => {
  if (skip) return;
  db = (await mongoose.createConnection(SERVER, { dbName: DB_NAME }).asPromise()).db;
  PORTS.forEach(start); // Both start on the empty database at the same moment.
  await Promise.all([ready(A), ready(B)]);
  admin = (await call(A, "POST", "/api/auth/login", { email: "admin@giftingwellness.com", password: PASSWORD })).body.token;
});

after(async () => {
  if (skip) return;
  servers.forEach((s) => s.kill());
  await db.dropDatabase();
  await mongoose.disconnect();
  await Promise.all(mongoose.connections.map((c) => c.close()));
});

test("an empty database starts with the catalogue and page content, but no orders or customers", { skip }, async () => {
  const catalog = seed("catalog");
  const rows = await db.collection("gw_catalog").find().sort({ pos: 1 }).toArray();
  assert.deepEqual(rows.map((r) => r.data.title), catalog.map((p) => p.title));
  assert.equal(await db.collection("gw_site_content").countDocuments(), 1);
  for (const name of ["orders", "enquiries", "catalogue_requests", "quotes", "backups"]) {
    assert.equal(await db.collection(`gw_${name}`).countDocuments(), 0, name);
  }
  const users = await db.collection("gw_users").find().toArray();
  assert.deepEqual(users.map((u) => u._id), ["admin@giftingwellness.com"]);
});

test("the public demo customer cannot sign in on a live site", { skip }, async () => {
  for (const s of [A, B]) {
    assert.equal((await call(s, "POST", "/api/auth/login", { email: "user@giftingwellness.com", password: "user123" })).status, 401);
  }
});

test("the admin password comes from the server settings, never from the database", { skip }, async () => {
  assert.ok(admin);
  const wrong = await call(B, "POST", "/api/auth/login", { email: "admin@giftingwellness.com", password: "admin123" });
  assert.equal(wrong.status, 401);
  const saved = await db.collection("gw_users").findOne({ _id: "admin@giftingwellness.com" });
  assert.equal(saved.data.passwordHash, undefined);
  assert.equal((await call(B, "GET", "/api/admin/users", null, admin)).status, 200);
});

test("site content saved on one server shows on the other", { skip }, async () => {
  const saved = await call(A, "PUT", "/api/site-content/contact-info", { phonePrimary: "+91 11111 22222" }, admin);
  assert.equal(saved.status, 200);
  const seen = await call(B, "GET", "/api/site-content");
  assert.equal(seen.body.content.contactInfo.phonePrimary, "+91 11111 22222");
});

test("orders placed on both servers at the same time are all kept", { skip }, async () => {
  const before = await db.collection("gw_orders").countDocuments();
  const product = seed("catalog")[0];
  const order = (n) => ({
    customer: { fullName: `Buyer ${n}`, email: `buyer${n}@example.com`, phone: "9999999999", address: "1 Test St", city: "Pune", postalCode: "411001" },
    items: [{ id: product.id, quantity: 50, size: "Free Size" }],
  });
  const results = await Promise.all([...Array(20).keys()].map((n) => call(n % 2 ? A : B, "POST", "/api/orders/enquiry", order(n))));
  assert.deepEqual(results.map((r) => r.status), Array(20).fill(201), JSON.stringify(results[0].body));
  assert.equal(await db.collection("gw_orders").countDocuments(), before + 20);

  const id = results[0].body.order.orderId;
  assert.equal((await call(A, "PATCH", `/api/orders/${id}/status`, { status: "confirmed" }, admin)).status, 200);
  assert.equal((await call(B, "GET", `/api/orders/${id}`, null, admin)).body.order.status, "confirmed");
});

test("one email address can only register once, even on two servers at once", { skip }, async () => {
  const account = { name: "Same Person", email: "same@example.com", password: "Passw0rd!23" };
  const results = await Promise.all([A, B].map((s) => call(s, "POST", "/api/auth/register", account)));
  assert.equal(results.filter((r) => r.status === 201).length, 1, JSON.stringify(results));
  for (const s of [A, B]) assert.equal((await call(s, "POST", "/api/auth/login", account)).status, 200);
});

test("enquiries and quote requests can be saved, updated and deleted", { skip }, async () => {
  const sent = await call(A, "POST", "/api/enquiries", { name: "Asha", email: "asha@example.com", phone: "9999999999", category: "Catalogue request: Bottles" });
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  const id = sent.body.enquiryId;
  assert.equal((await call(B, "PATCH", `/api/enquiries/${id}/status`, { status: "closed" }, admin)).status, 200);
  assert.equal((await db.collection("gw_catalogue_requests").findOne({ _id: id })).data.status, "closed");
  assert.equal((await call(A, "DELETE", `/api/enquiries/${id}`, null, admin)).status, 200);
  assert.equal(await db.collection("gw_enquiries").findOne({ _id: id }), null);
  assert.equal(await db.collection("gw_catalogue_requests").findOne({ _id: id }), null);
});

test("products can be added, edited, imported, rolled back and deleted across servers", { skip }, async () => {
  const total = async (s) => (await call(s, "GET", "/api/products?limit=1")).body;
  const start = (await total(A)).total;
  const made = await call(A, "POST", "/api/products", { title: "Persisted Bottle", price: 100, category: "Drinkware", image: "/x.jpg" }, admin);
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const { id } = made.body.product;
  assert.equal((await total(B)).total, start + 1);
  assert.equal((await db.collection("gw_catalog").find().sort({ pos: 1 }).limit(1).toArray())[0].data.id, id);
  assert.equal((await call(B, "PUT", `/api/products/${id}`, { title: "Persisted Flask" }, admin)).status, 200);
  assert.equal((await call(A, "GET", `/api/products/${id}`)).body.product.title, "Persisted Flask");

  const items = [{ title: "Imported Pen", price: 10, category: "Stationery", sku: "PERSIST-PEN-1", image: "/p.jpg" }];
  const imported = await call(B, "POST", "/api/products/bulk-import", { products: items, duplicateMode: "skip", dryRun: false }, admin);
  assert.equal(imported.status, 201, JSON.stringify(imported.body));
  assert.equal((await total(A)).total, start + 2);
  const undone = await call(A, "POST", "/api/products/bulk-import/rollback", { importId: imported.body.importId }, admin);
  assert.equal(undone.status, 200, JSON.stringify(undone.body));
  assert.equal((await total(B)).total, start + 1);

  assert.equal((await call(B, "DELETE", `/api/products/${id}`, null, admin)).status, 200);
  assert.equal((await total(A)).total, start);
  assert.equal(await db.collection("gw_catalog").countDocuments(), start);
});

test("an uploaded image is served by the other server", { skip }, async () => {
  const bytes = crypto.randomBytes(2000);
  const sent = await call(A, "POST", "/api/upload", { image: `data:image/png;base64,${bytes.toString("base64")}` }, admin);
  assert.equal(sent.status, 201);
  const res = await fetch(B + sent.body.url);
  assert.equal(res.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes);
  assert.equal((await fetch(`${B}/uploads/prod-missing.png`)).status, 404);
});

test("visits are counted together", { skip }, async () => {
  await Promise.all([A, B, A, B].map((s, i) => call(s, "POST", "/api/analytics/visit", { visitorId: `visitor-${i % 2}-aaaa`, path: "/products" })));
  const { today, topPages } = (await call(A, "GET", "/api/admin/analytics", null, admin)).body;
  assert.deepEqual(today, { views: 4, visitors: 2 });
  assert.deepEqual(topPages[0], { path: "/products", views: 4 });
});

test("everything is still there after a restart, and the project files are untouched", { skip }, async () => {
  servers.forEach((s) => s.kill());
  await new Promise((r) => setTimeout(r, 500));
  start(PORTS[0]);
  await ready(A);
  assert.equal((await call(A, "GET", "/api/site-content")).body.content.contactInfo.phonePrimary, "+91 11111 22222");
  assert.equal((await call(A, "POST", "/api/auth/login", { email: "same@example.com", password: "Passw0rd!23" })).status, 200);
  assert.equal(seed("users").some((u) => u.email === "same@example.com"), false);
  assert.notEqual(seed("site_content").contactInfo.phonePrimary, "+91 11111 22222");
});

test("a shop that is already live gets newly shipped products once, and keeps the admin's changes", { skip }, async () => {
  const isNew = { "data.id": { $gte: 30001, $lte: 30847 } };
  const added = 81 + 179 + 126 + 45 + 72 + 147;
  const newSubcategories = {
    apparels: ["Sweatshirts", "Track Pants", "Caps", "Track Suits", "Shorts", "Socks", "Formal Shirts", "Blazers", "Neck Ties", "Casual Shirts", "Jeans", "Sunglasses"],
    bags: ["Waist Pouch", "Kids Luggage", "Travel Pillows"],
    "diary-notebooks": ["Power Bank Diaries"],
    "electrical-gadgets": ["Earbuds", "Neckbands", "Soundbars", "Party Speakers", "Smart Rings & Trackers"],
  };
  const site = () => db.collection("gw_site_content").findOne({ _id: "site" });
  const restart = async () => {
    servers.forEach((s) => s.kill());
    await new Promise((r) => setTimeout(r, 500));
    PORTS.forEach(start);
    await Promise.all([ready(A), ready(B)]);
    const lists = await Promise.all([A, B].map((s) => call(s, "GET", "/api/products?limit=1")));
    return lists.map((l) => l.body.total);
  };

  // The shop as it was before the products were shipped.
  await db.collection("gw_catalog").deleteMany(isNew);
  await db.collection("gw_meta").deleteMany({ _id: { $in: ["_added:puma-reebok-2026", "_added:swiss-military-adidas-2026", "_added:jack-jones-ucb-2026", "_added:marks-spencer-new-year-2026", "_added:boat-scott-2026", "_added:american-tourister-apparel-2026"] } });
  await db.collection("gw_site_content").updateOne({ _id: "site" }, { $pull: { "data.giftingCategories": { id: { $in: ["sports-gifts", "footwear"] } } } });
  for (const [id, names] of Object.entries(newSubcategories)) {
    await db.collection("gw_site_content").updateOne(
      { _id: "site", "data.giftingCategories.id": id },
      { $pull: { "data.giftingCategories.$.subcategories": { name: { $in: names } } } }
    );
  }
  const before = await db.collection("gw_catalog").countDocuments();

  assert.deepEqual(await restart(), [before + added, before + added]);
  assert.equal(await db.collection("gw_catalog").countDocuments(), before + added);
  const categories = (await site()).data.giftingCategories;
  for (const id of ["sports-gifts", "footwear"]) assert.equal(categories.filter((c) => c.id === id).length, 1, id);
  const expected = { ...newSubcategories, "sports-gifts": ["Cricket", "Football", "Wrist Bands"] };
  for (const [id, wanted] of Object.entries(expected)) {
    const names = categories.find((c) => c.id === id).subcategories.map((s) => s.name);
    for (const name of wanted) assert.equal(names.filter((n) => n === name).length, 1, name);
  }
  assert.equal((await site()).data.contactInfo.phonePrimary, "+91 11111 22222");

  assert.equal((await call(A, "DELETE", "/api/products/30001", null, admin)).status, 200);
  assert.equal((await call(B, "PUT", "/api/products/30002", { price: 999 }, admin)).status, 200);
  assert.deepEqual(await restart(), [before + added - 1, before + added - 1]);
  assert.equal((await call(A, "GET", "/api/products/30001")).status, 404);
  assert.equal((await call(B, "GET", "/api/products/30002")).body.product.price, 999);

  // The live shop today: it already has the earlier additions and only gets the newest one.
  const newest = { bags: ["Kids Luggage", "Travel Pillows"], apparels: ["Casual Shirts", "Jeans", "Sunglasses"] };
  await db.collection("gw_catalog").deleteMany({ "data.id": { $gte: 30701, $lte: 30847 } });
  await db.collection("gw_meta").deleteOne({ _id: "_added:american-tourister-apparel-2026" });
  for (const [id, names] of Object.entries(newest)) {
    await db.collection("gw_site_content").updateOne(
      { _id: "site", "data.giftingCategories.id": id },
      { $pull: { "data.giftingCategories.$.subcategories": { name: { $in: names } } } }
    );
  }
  assert.deepEqual(await restart(), [before + added - 1, before + added - 1]);
  assert.equal((await call(A, "GET", "/api/products/30001")).status, 404);
  assert.equal((await call(B, "GET", "/api/products/30002")).body.product.price, 999);
  const updated = (await site()).data.giftingCategories;
  for (const [id, names] of Object.entries(newest)) {
    const current = updated.find((c) => c.id === id).subcategories.map((s) => s.name);
    assert.deepEqual(current.slice(-names.length), names);
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import productsRouter, { getLiveProductsCatalog, resetCatalogForTesting } from "../src/routes/products.js";
import ordersRouter from "../src/routes/orders.js";
import { JWT_SECRET } from "../src/middleware/auth.js";
import { findUserByEmail } from "../src/data/users.js";

const photos = ["/a.jpg", "/b.jpg", "/c.jpg"];
const item = (id, sku) => ({ id, sku, title: `Bottle ${sku}`, price: 100, originalPrice: 100, category: "bottles", image: photos[0], img: photos[0], images: photos, sizes: ["Free Size"] });

const run = (name, fn) =>
  test(name, async () => {
    const before = getLiveProductsCatalog();
    resetCatalogForTesting([item(1, "ONE"), item(2, "TWO-A"), item(2, "TWO-B")]);
    const app = express();
    app.use(express.json());
    app.use("/api/products", productsRouter);
    app.use("/api/orders", ordersRouter);
    const server = app.listen(0);
    const admin = findUserByEmail("admin@giftingwellness.com");
    const token = jwt.sign({ id: admin.id, email: admin.email, role: admin.role, name: admin.name }, JWT_SECRET, { expiresIn: "1h" });
    const call = async (method, path, body, auth = true) => {
      const res = await fetch(`http://localhost:${server.address().port}/api${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${token}` } : {}) },
        body: body && JSON.stringify(body),
      });
      return { status: res.status, data: await res.json() };
    };
    try {
      await fn(call);
    } finally {
      server.close();
      resetCatalogForTesting(before);
    }
  });

const order = (id) => ({
  customer: { fullName: "Test Person", email: "test@example.com", phone: "9000000000", address: "1 Test St", city: "Hyderabad", postalCode: "500001" },
  items: [{ id, quantity: 1 }],
});

run("Changing stock keeps every photo and can be switched back", async (call) => {
  const out = await call("PUT", "/products/1", { inStock: false });
  assert.equal(out.status, 200);
  assert.equal(out.data.product.inStock, false);
  assert.deepEqual(out.data.product.images, photos);
  const shop = await call("GET", "/products/1", undefined, false);
  assert.equal(shop.data.product.inStock, false);
  const back = await call("PUT", "/products/1", { inStock: true });
  assert.equal(back.data.product.inStock, true);
});

run("Stock must be true or false, and only an admin can change it or remove a product", async (call) => {
  assert.equal((await call("PUT", "/products/1", { inStock: "no" })).status, 400);
  assert.equal((await call("PUT", "/products/1", { inStock: false }, false)).status, 401);
  assert.equal((await call("DELETE", "/products/1", undefined, false)).status, 401);
  assert.equal(getLiveProductsCatalog().length, 3);
});

run("Out-of-stock products can't be ordered, signed in or as a guest", async (call) => {
  await call("PUT", "/products/1", { inStock: false });
  for (const [path, auth] of [["/orders", true], ["/orders/enquiry", false]]) {
    const res = await call("POST", path, order(1), auth);
    assert.equal(res.status, 409, path);
    assert.match(res.data.message, /out of stock/i);
  }
});

run("With a shared id, the SKU decides which product is changed or removed", async (call) => {
  await call("PUT", "/products/2?sku=TWO-B", { inStock: false });
  assert.deepEqual(getLiveProductsCatalog().map((p) => p.inStock), [undefined, undefined, false]);
  assert.equal((await call("DELETE", "/products/2?sku=TWO-A")).status, 200);
  assert.deepEqual(getLiveProductsCatalog().map((p) => p.sku), ["ONE", "TWO-B"]);
  assert.equal((await call("DELETE", "/products/2?sku=NOPE")).status, 404);
});

run("Several products can be removed together, all or none, by an admin only", async (call) => {
  const pick = [{ id: 1, sku: "ONE" }, { id: 2, sku: "TWO-B" }];
  const skus = () => getLiveProductsCatalog().map((p) => p.sku);
  assert.equal((await call("POST", "/products/bulk-remove", { products: pick }, false)).status, 401);
  for (const products of [undefined, [], [{ id: "1" }], [null]]) {
    assert.equal((await call("POST", "/products/bulk-remove", { products })).status, 400);
  }
  assert.equal((await call("POST", "/products/bulk-remove", { products: [...pick, { id: 9 }] })).status, 409);
  assert.deepEqual(skus(), ["ONE", "TWO-A", "TWO-B"]);
  const done = await call("POST", "/products/bulk-remove", { products: pick });
  assert.equal(done.data.removed, 2);
  assert.deepEqual(skus(), ["TWO-A"]);
});

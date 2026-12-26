import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET ||= "test_secret_for_admin_access_0123456789abcdef";

const { adminApp } = await import("../src/server.js");
const { ADMIN_EMAILS } = await import("../src/middleware/auth.js");
const { createUser, usersStore } = await import("../src/data/users.js");
const { generateToken } = await import("../src/routes/auth.js");

// Loads the user store in a fresh process and reports whether each password opens the admin account.
const adminAccepts = (env, passwords) => {
  const code = `
    const { findUserByEmail } = await import("./src/data/users.js");
    const bcrypt = (await import("bcryptjs")).default;
    const hash = findUserByEmail("admin@giftingwellness.com").passwordHash;
    console.log("RESULT" + JSON.stringify(${JSON.stringify(passwords)}.map((p) => bcrypt.compareSync(p, hash))));`;
  const out = execFileSync(process.execPath, ["--input-type=module", "-e", code], {
    cwd: new URL("..", import.meta.url),
    env: { ...process.env, VERCEL: "", ADMIN_PASSWORD: "", ...env },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return JSON.parse(out.split("RESULT")[1]);
};

const PRIVATE = "a-private-test-password";

test("live site rejects the demo admin password", () => {
  assert.deepEqual(adminAccepts({ NODE_ENV: "production" }, ["admin123", ""]), [false, false]);
  assert.deepEqual(adminAccepts({ NODE_ENV: "", VERCEL: "1" }, ["admin123"]), [false]);
});

test("live site accepts only ADMIN_PASSWORD, and ignores a short one", () => {
  assert.deepEqual(adminAccepts({ NODE_ENV: "production", ADMIN_PASSWORD: PRIVATE }, [PRIVATE, "admin123"]), [true, false]);
  assert.deepEqual(adminAccepts({ NODE_ENV: "production", ADMIN_PASSWORD: "admin123" }, ["admin123"]), [false]);
});

test("local development keeps the demo password", () => {
  assert.deepEqual(adminAccepts({ NODE_ENV: "development" }, ["admin123"]), [true]);
});

test("an admin email cannot be claimed by signing up, and an email match alone is not admin", async (t) => {
  const server = adminApp.listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}`;

  for (const email of ADMIN_EMAILS) {
    const res = await fetch(`${base}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Someone Else", email: email.toUpperCase(), password: "password1" }),
    });
    assert.equal(res.status, 403);
  }

  const email = ADMIN_EMAILS.find((e) => !usersStore.some((u) => u.email === e));
  const user = createUser({ name: "Someone Else", email, password: "password1" });
  t.after(() => usersStore.splice(usersStore.indexOf(user), 1));
  const res = await fetch(`${base}/api/admin/users`, { headers: { Authorization: `Bearer ${generateToken(user)}` } });
  assert.equal(res.status, 403);
});

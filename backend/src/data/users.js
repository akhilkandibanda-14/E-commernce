import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { markDirty, registerStore, usingDatabase } from "./persistence.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const USERS_FILE = path.join(__dirname, "users.json");

const IS_LIVE = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
const MIN_ADMIN_PASSWORD_LENGTH = 12;

/**
 * Password for the built-in admin account. ADMIN_PASSWORD always wins. The public demo
 * password works only in local development: on a live site without a valid ADMIN_PASSWORD
 * the account gets a random password, so nobody can sign in to it.
 */
const getAdminPassword = () => {
  const configured = (process.env.ADMIN_PASSWORD || "").trim();
  if (configured.length >= MIN_ADMIN_PASSWORD_LENGTH) return configured;
  if (configured) {
    console.warn(`[UsersStore] ADMIN_PASSWORD is ignored: use at least ${MIN_ADMIN_PASSWORD_LENGTH} characters.`);
  }
  if (!IS_LIVE) return "admin123";
  console.warn("[UsersStore] Admin email sign-in is off: set ADMIN_PASSWORD to turn it on.");
  return crypto.randomBytes(32).toString("hex");
};

// The demo customer has a public password, so it exists only in local development.
const DEMO_CUSTOMER_ID = "usr_user_02";
const isAvailable = (user) => !(IS_LIVE && user.id === DEMO_CUSTOMER_ID);

// Initial pre-configured seed users
export const INITIAL_USERS = [
  {
    id: "usr_admin_02",
    name: "Store Administrator",
    email: "admin@giftingwellness.com",
    passwordHash: bcrypt.hashSync(getAdminPassword(), 10),
    role: "admin",
    createdAt: new Date().toISOString(),
  },
  {
    id: DEMO_CUSTOMER_ID,
    name: "Corporate Client",
    email: "user@giftingwellness.com",
    passwordHash: bcrypt.hashSync("user123", 10),
    role: "user",
    createdAt: new Date().toISOString(),
  },
].filter(isAvailable);

// In-memory users array for synchronous auth checks
export const usersStore = [...INITIAL_USERS];

/**
 * Loads registered users from disk and merges with initial users
 */
const loadUsersFromDisk = () => {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const raw = fs.readFileSync(USERS_FILE, "utf8");
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        for (const u of list) {
          if (u && u.email && isAvailable(u) && !usersStore.some((existing) => existing.email.toLowerCase() === u.email.toLowerCase())) {
            usersStore.push(u);
          }
        }
      }
    }
  } catch (err) {
    console.warn("[UsersStore] Could not read users.json:", err.message);
  }
};

/**
 * Persists dynamic registered users atomically to disk
 */
const saveUsersToDisk = () => {
  if (usingDatabase()) return markDirty("users");
  try {
    const tmp = path.join(__dirname, `.users.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 6)}`);
    fs.writeFileSync(tmp, JSON.stringify(usersStore, null, 2), "utf8");
    fs.renameSync(tmp, USERS_FILE);
  } catch (err) {
    console.error("[UsersStore] Failed to persist users to disk:", err.message);
  }
};

export const findUserByEmail = (email) => {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  return usersStore.find((u) => u.email.toLowerCase() === normalized) || null;
};

export const findUserById = (id) => {
  return usersStore.find((u) => u.id === id) || null;
};

export const createUser = ({ name, email, password, role = "user", company = "", phone = "" }) => {
  const existing = findUserByEmail(email);
  if (existing) {
    throw new Error("A user with this email address already exists.");
  }

  const newUser = {
    id: `usr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 10),
    role: role === "admin" ? "admin" : "user",
    company: company ? company.trim() : "",
    phone: phone ? phone.trim() : "",
    createdAt: new Date().toISOString(),
  };

  usersStore.push(newUser);
  saveUsersToDisk();

  return newUser;
};

export const updateUserProfile = (id, updates) => {
  const user = findUserById(id);
  if (!user) return null;

  if (updates.name) user.name = updates.name.trim();
  if (updates.company !== undefined) user.company = updates.company.trim();
  if (updates.phone !== undefined) user.phone = updates.phone.trim();
  user.updatedAt = new Date().toISOString();

  saveUsersToDisk();
  return user;
};

/** Stamp a successful sign-in so the admin Users page can show "last signed in". */
export const recordLogin = (id) => {
  const user = findUserById(id);
  if (!user) return;
  user.lastLoginAt = new Date().toISOString();
  saveUsersToDisk();
};

loadUsersFromDisk();

// The built-in accounts always take their password and role from this server's settings, so
// changing ADMIN_PASSWORD works and a password in the database can never replace it.
const builtInAccounts = new Map(INITIAL_USERS.map((u) => [u.id, u]));

const withoutBuiltInPassword = (user) => {
  if (!builtInAccounts.has(user.id)) return user;
  const { passwordHash: _omitted, ...rest } = user;
  return rest;
};

registerStore("users", {
  read: () => usersStore.map(withoutBuiltInPassword),
  startWith: () => INITIAL_USERS.map(withoutBuiltInPassword),
  apply: (list) => {
    const saved = new Map(list.map((u) => [u.id, u]));
    const builtIn = INITIAL_USERS.map((u) => ({
      ...u,
      ...saved.get(u.id),
      email: u.email,
      role: u.role,
      passwordHash: u.passwordHash,
    }));
    usersStore.splice(0, usersStore.length, ...builtIn, ...list.filter((u) => isAvailable(u) && !builtInAccounts.has(u.id)));
  },
  // One account per email address, even if two servers register it at the same moment.
  id: (user) => user.email.toLowerCase(),
});

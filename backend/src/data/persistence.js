import dotenv from "dotenv";
dotenv.config();
import { connectDB, getDb } from "../db.js";
import { applyCatalogueAdditions } from "./catalogueAdditions.js";

/**
 * Durable storage for every store in this folder.
 *
 * Without MONGODB_URI the stores read and write the JSON files next to them (local development).
 * With MONGODB_URI, MongoDB is the source of truth and the JSON files are only the starting data
 * for an empty database. Hosts such as Vercel need this: their disk is read-only, and several
 * copies of the server can run at once.
 *
 * Stores stay synchronous and in memory. For each API request:
 *   1. databaseGate -> refresh(): reload any store that another server copy has changed.
 *   2. The route changes its store, which calls markDirty(name).
 *   3. commit(): write the changed records before the response is sent. If that fails, the
 *      in-memory change is undone and the request reports an error instead of success.
 *
 * Each record is its own document, so two servers saving different orders never overwrite each other.
 */

const PREFIX = "gw_";
const META = `${PREFIX}meta`;
const SEED_TIMEOUT_MS = 60 * 1000;
const RETRY_CONNECT_AFTER_MS = 3000;

const stores = new Map();

export const usingDatabase = () => Boolean((process.env.MONGODB_URI || "").trim());

/**
 * @param {string} name     Collection name (without prefix).
 * @param {object} options
 * @param {() => object[]} options.read            Current records, in order.
 * @param {(records: object[]) => void} options.apply  Replace the in-memory records.
 * @param {(record: object) => string} options.id  Unique id of a record.
 * @param {(path: string) => boolean} [options.onlyFor]  Load only for these request paths.
 * @param {() => object[]} [options.startWith]  Records a new, empty database starts with. Without it
 *   the collection starts empty, so test orders and accounts never reach a live site.
 */
export const registerStore = (name, { read, apply, id, onlyFor = null, startWith = null }) => {
  stores.set(name, { name, read, apply, id, onlyFor, startWith, version: null, loaded: false, synced: new Map() });
};

export const UNAVAILABLE = {
  success: false,
  message: "We couldn't reach the store's database, so nothing was saved. Please try again in a minute.",
};

const collection = (name) => getDb().collection(`${PREFIX}${name}`);

// ------------------------------------------------------------------ one task at a time
let queue = Promise.resolve();
const exclusive = (task) => {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
};

// ------------------------------------------------------------------ records <-> documents
/** Snapshot of a store: Map of document id -> { json, pos }. `pos` keeps the list order. */
const snapshot = (store, records = store.read()) => {
  const next = new Map();
  for (const record of records) {
    const base = String(store.id(record));
    let key = base;
    for (let n = 2; next.has(key); n += 1) key = `${base}~${n}`;
    next.set(key, { json: JSON.stringify(record), pos: null });
  }

  // Keep known positions, and give new records one between their neighbours, so adding a product
  // to the top of the catalogue writes one document instead of all of them.
  const rows = [...next.entries()];
  rows.forEach(([key, row]) => {
    row.pos = store.synced.get(key)?.pos ?? null;
  });
  let previous = null;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i][1];
    if (row.pos === null) {
      let j = i;
      while (j < rows.length && rows[j][1].pos === null) j += 1;
      const after = j < rows.length ? rows[j][1].pos : null;
      const count = j - i;
      for (let k = 0; k < count; k += 1) {
        let pos;
        if (previous === null && after === null) pos = k;
        else if (previous === null) pos = after - (count - k);
        else if (after === null) pos = previous + k + 1;
        else pos = previous + ((after - previous) * (k + 1)) / (count + 1);
        rows[i + k][1].pos = pos;
      }
      i = j - 1;
      previous = rows[i][1].pos;
    } else {
      previous = row.pos;
    }
  }
  const ordered = rows.every(([, row], i) => i === 0 || row.pos > rows[i - 1][1].pos);
  if (!ordered) rows.forEach(([, row], i) => (row.pos = i));
  return next;
};

const applySynced = (store) => {
  store.apply([...store.synced.values()].sort((a, b) => a.pos - b.pos).map((row) => JSON.parse(row.json)));
};

// ------------------------------------------------------------------ writing
const dirty = new Set();
let pending = null; // The batch that collects changes until its turn to be written.
let running = null; // The batch being written now.

const newBatch = () => {
  const batch = {};
  batch.promise = new Promise((resolve, reject) => Object.assign(batch, { resolve, reject }));
  batch.promise.catch(() => {}); // Reported through commit(); never an unhandled rejection.
  return batch;
};

/** Call after changing a store. The change is written by the next commit(). */
export const markDirty = (name) => {
  if (!usingDatabase()) return;
  const store = stores.get(name);
  if (!store?.loaded) return; // Still only the starting data; nothing to save yet.
  dirty.add(store);
  pending ||= newBatch();
};

const writeStore = async (store) => {
  const next = snapshot(store);
  const ops = [];
  for (const [key, row] of next) {
    const before = store.synced.get(key);
    if (!before) {
      // insertOne on purpose: if another server just used this id, fail instead of replacing it.
      ops.push({ insertOne: { document: { _id: key, pos: row.pos, data: JSON.parse(row.json) } } });
    } else if (before.json !== row.json || before.pos !== row.pos) {
      ops.push({
        updateOne: {
          filter: { _id: key },
          update: { $set: { pos: row.pos, data: JSON.parse(row.json) } },
          upsert: true,
        },
      });
    }
  }
  for (const key of store.synced.keys()) {
    if (!next.has(key)) ops.push({ deleteOne: { filter: { _id: key } } });
  }
  if (ops.length === 0) return;

  await collection(store.name).bulkWrite(ops);
  const meta = await getDb()
    .collection(META)
    .findOneAndUpdate({ _id: store.name }, { $inc: { version: 1 } }, { upsert: true, returnDocument: "after" });
  // Another server saved something in between: reload on the next request.
  store.version = store.version !== null && meta.version === store.version + 1 ? meta.version : null;
  store.synced = next;
};

const writePending = async () => {
  if (!pending) return;
  running = pending;
  pending = null;
  const changed = [...dirty];
  dirty.clear();
  try {
    for (const store of changed) await writeStore(store);
    running.resolve();
  } catch (err) {
    console.error("[Persistence] Save failed, change undone:", err.message);
    for (const store of new Set([...changed, ...dirty])) {
      applySynced(store);
      store.version = null; // Re-read the database before trusting this copy again.
    }
    dirty.clear();
    const failure = new Error(UNAVAILABLE.message); // Shown to people, so no database details.
    running.reject(failure);
    pending?.reject(failure);
    pending = null;
  } finally {
    running = null;
  }
};

/** Resolves once every change made so far is stored. Rejects if it could not be saved. */
export const commit = async () => {
  const waitFor = [running?.promise, pending?.promise].filter(Boolean);
  if (waitFor.length === 0) return;
  if (pending) exclusive(writePending);
  await Promise.all(waitFor);
};

// ------------------------------------------------------------------ reading
const loadStore = async (store, version) => {
  const docs = await collection(store.name).find({}).sort({ pos: 1 }).toArray();
  if (dirty.has(store)) return; // Changed while loading: save that first, reload next time.
  store.synced = new Map(docs.map((d) => [d._id, { json: JSON.stringify(d.data), pos: d.pos }]));
  applySynced(store);
  store.version = version;
  store.loaded = true;
};

/** Copy the starting data into an empty database. Only one server does it; the others wait. */
let seeded = false;
const ensureSeeded = async () => {
  if (seeded) return;
  const meta = getDb().collection(META);
  const deadline = Date.now() + SEED_TIMEOUT_MS;
  for (;;) {
    const state = await meta.findOne({ _id: "_seed" });
    if (state?.done) break;
    let mine = false;
    if (!state) {
      mine = await meta.insertOne({ _id: "_seed", at: new Date() }).then(
        () => true,
        (err) => {
          if (err.code === 11000) return false;
          throw err;
        }
      );
    } else if (Date.now() - state.at.getTime() > SEED_TIMEOUT_MS) {
      const taken = await meta.updateOne({ _id: "_seed", at: state.at }, { $set: { at: new Date() } });
      mine = taken.modifiedCount === 1; // The first server stopped halfway.
    }
    if (mine) {
      console.log("[Persistence] Empty database: copying the starting data.");
      for (const store of stores.values()) {
        if (!store.startWith) continue;
        const ops = [...snapshot(store, store.startWith())].map(([key, row]) => ({
          updateOne: {
            filter: { _id: key },
            update: { $setOnInsert: { pos: row.pos, data: JSON.parse(row.json) } },
            upsert: true,
          },
        }));
        if (ops.length > 0) await collection(store.name).bulkWrite(ops, { ordered: false });
      }
      await meta.updateOne({ _id: "_seed" }, { $set: { done: true } });
      break;
    }
    if (Date.now() > deadline) throw new Error("The database is still being prepared.");
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  seeded = true;
};

let lastConnectFailure = 0;
const connect = async () => {
  if (getDb()) return;
  if (Date.now() - lastConnectFailure < RETRY_CONNECT_AFTER_MS) throw new Error("MongoDB is not reachable.");
  if (!(await connectDB())) {
    lastConnectFailure = Date.now();
    throw new Error("MongoDB is not reachable.");
  }
};

const refreshNow = async (needed) => {
  await connect();
  await ensureSeeded();
  await writePending();
  const meta = getDb().collection(META);
  let metas = await meta.find({}).toArray();
  try {
    const added = await applyCatalogueAdditions(new Set(metas.map((m) => m._id)), { collection, meta });
    if (added) metas = await meta.find({}).toArray();
  } catch (err) {
    // The shop keeps working with what it has; the next request tries again.
    console.error("[Persistence] Could not add the new products:", err.message);
  }
  const versions = new Map(metas.map((m) => [m._id, m.version || 0]));
  await Promise.all(
    needed.map((store) => {
      const version = versions.get(store.name) || 0;
      return store.loaded && store.version === version ? null : loadStore(store, version);
    })
  );
};

// Requests that arrive while a check is still queued share it.
const queuedRefresh = new Map();
export const refresh = (path = "") => {
  const needed = [...stores.values()].filter((s) => !s.onlyFor || s.onlyFor(path));
  const key = needed.map((s) => s.name).join();
  if (!queuedRefresh.has(key)) {
    queuedRefresh.set(
      key,
      exclusive(() => {
        queuedRefresh.delete(key);
        return refreshNow(needed);
      })
    );
  }
  return queuedRefresh.get(key);
};

// ------------------------------------------------------------------ Express
/** Public pages can still show the last known catalogue and content while the database is away. */
const canServeWithoutDatabase = (req) =>
  req.method === "GET" && /^\/api\/(products|site-content)(\/|\?|$)/.test(req.originalUrl) &&
  !req.originalUrl.startsWith("/api/products/bulk-import");

/** Mount on /api before the routes. Does nothing when MONGODB_URI is not set. */
export const databaseGate = async (req, res, next) => {
  if (!usingDatabase() || req.method === "OPTIONS") return next();

  try {
    await refresh(req.originalUrl);
  } catch (err) {
    console.error("[Persistence] Database unavailable:", err.message);
    if (!canServeWithoutDatabase(req)) return res.status(503).json(UNAVAILABLE);
  }

  if (req.method !== "GET") {
    const sendJson = res.json.bind(res);
    res.json = (body) => {
      commit().then(
        () => sendJson(body),
        () => sendJson.call(res.status(503), UNAVAILABLE)
      );
      return res;
    };
  }
  next();
};

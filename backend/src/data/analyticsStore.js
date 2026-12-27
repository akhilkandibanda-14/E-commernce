import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getDb } from "../db.js";
import { usingDatabase } from "./persistence.js";

// Privacy-light visit counter for the admin "Users & visitors" page.
// Stores per day: page views, page paths, and anonymous random visitor ids generated
// in the browser. No IP addresses, names or emails are recorded.

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ANALYTICS_FILE = path.join(__dirname, "analytics.json");

const KEEP_DAYS = 90;
const MAX_PAGES_PER_DAY = 300;

let cache = null;
let saveTimer = null;

const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

const load = () => {
  if (cache) return cache;
  try {
    if (fs.existsSync(ANALYTICS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ANALYTICS_FILE, "utf-8"));
      cache = parsed && typeof parsed.days === "object" ? parsed : { days: {} };
      return cache;
    }
  } catch (err) {
    console.warn("[AnalyticsStore] Could not read analytics.json, starting fresh:", err.message);
  }
  cache = { days: {} };
  return cache;
};

const prune = () => {
  const cutoff = dayKey(new Date(Date.now() - KEEP_DAYS * 86400000));
  for (const key of Object.keys(cache.days)) {
    if (key < cutoff) delete cache.days[key];
  }
};

// Batch writes so a busy page doesn't write the file on every request.
const scheduleSave = () => {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      prune();
      const tmp = `${ANALYTICS_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(cache), "utf-8");
      fs.renameSync(tmp, ANALYTICS_FILE);
    } catch (err) {
      console.error("[AnalyticsStore] Failed to save analytics.json:", err.message);
    }
  }, 3000);
  saveTimer.unref?.();
};

// With MongoDB: one counter document per day and total / visitor / page, increased in place so
// several servers can count at once. Counters delete themselves after KEEP_DAYS.
let visitsReady = null;
const visits = async () => {
  const collection = getDb()?.collection("gw_visits");
  if (!collection) return null;
  visitsReady ||= Promise.all([
    collection.createIndex({ at: 1 }, { expireAfterSeconds: KEEP_DAYS * 86400 }),
    collection.createIndex({ day: 1, kind: 1 }),
  ]).catch((err) => {
    visitsReady = null;
    throw err;
  });
  await visitsReady;
  return collection;
};

const recordVisitInDatabase = async ({ visitorId, path: pagePath }) => {
  const collection = await visits();
  if (!collection) return;
  const day = dayKey();
  const count = (kind, key) =>
    collection.updateOne(
      { _id: `${day}|${kind}|${key}` },
      { $inc: { n: 1 }, $setOnInsert: { day, kind, key, at: new Date() } },
      { upsert: true }
    );
  const countPage = async () => {
    const known = await collection.updateOne({ _id: `${day}|page|${pagePath}` }, { $inc: { n: 1 } });
    if (known.matchedCount > 0) return;
    const pages = await collection.countDocuments({ day, kind: "page" }, { limit: MAX_PAGES_PER_DAY });
    if (pages < MAX_PAGES_PER_DAY) await count("page", pagePath);
  };
  await Promise.all([count("total", ""), count("visitor", visitorId), countPage()]);
};

/** Same shape as analytics.json, so the summary below works for both. */
const loadDaysFromDatabase = async () => {
  const data = { days: {} };
  const collection = await visits();
  if (!collection) return data;
  const from = dayKey(new Date(Date.now() - 30 * 86400000));
  const rows = await collection.find({ day: { $gte: from } }, { projection: { day: 1, kind: 1, key: 1, n: 1 } }).toArray();
  for (const row of rows) {
    const day = (data.days[row.day] ||= { views: 0, visitors: {}, pages: {} });
    if (row.kind === "total") day.views = row.n;
    else if (row.kind === "visitor") day.visitors[row.key] = 1;
    else day.pages[row.key] = row.n;
  }
  return data;
};

/** Record one page view. visitorId is an anonymous browser-generated id. */
export const recordVisit = async ({ visitorId, path: pagePath }) => {
  if (usingDatabase()) return recordVisitInDatabase({ visitorId, path: pagePath });
  const data = load();
  const key = dayKey();
  const day = (data.days[key] ||= { views: 0, visitors: {}, pages: {} });
  day.views += 1;
  day.visitors[visitorId] = 1;
  if (day.pages[pagePath] !== undefined || Object.keys(day.pages).length < MAX_PAGES_PER_DAY) {
    day.pages[pagePath] = (day.pages[pagePath] || 0) + 1;
  }
  scheduleSave();
};

/** Totals for today / 7 / 30 days, a 30-day daily series, and top pages. */
export const getVisitSummary = async () => {
  const data = usingDatabase() ? await loadDaysFromDatabase() : load();
  const today = new Date();
  const series = [];
  const uniq = { d1: new Set(), d7: new Set(), d30: new Set() };
  const views = { d1: 0, d7: 0, d30: 0 };
  const pages = {};

  for (let i = 29; i >= 0; i -= 1) {
    const key = dayKey(new Date(today.getTime() - i * 86400000));
    const day = data.days[key];
    const ids = day ? Object.keys(day.visitors) : [];
    series.push({ date: key, views: day?.views || 0, visitors: ids.length });
    if (!day) continue;
    const windows = i === 0 ? ["d1", "d7", "d30"] : i < 7 ? ["d7", "d30"] : ["d30"];
    for (const w of windows) {
      views[w] += day.views;
      ids.forEach((id) => uniq[w].add(id));
    }
    for (const [p, n] of Object.entries(day.pages)) pages[p] = (pages[p] || 0) + n;
  }

  return {
    today: { views: views.d1, visitors: uniq.d1.size },
    last7Days: { views: views.d7, visitors: uniq.d7.size },
    last30Days: { views: views.d30, visitors: uniq.d30.size },
    daily: series,
    topPages: Object.entries(pages)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([pagePath, count]) => ({ path: pagePath, views: count })),
  };
};

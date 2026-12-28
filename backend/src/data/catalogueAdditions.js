import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DEFAULT_SITE_CONTENT } from "./defaultSiteContent.js";

/**
 * Products added to catalog.json after a shop went live.
 *
 * catalog.json only fills an empty database, so a running shop would never get them. Each entry
 * here is copied into the database once. After that the admin owns the products: a changed price
 * stays changed and a removed product stays removed.
 */
const ADDITIONS = [
  {
    name: "puma-reebok-2026",
    products: (p) => p.id >= 30001 && p.id <= 30081,
    subcategories: { apparels: ["Sweatshirts", "Track Pants", "Caps"] },
    categories: ["sports-gifts"],
  },
  {
    name: "swiss-military-adidas-2026",
    products: (p) => p.id >= 30101 && p.id <= 30279,
    subcategories: {
      apparels: ["Track Suits", "Shorts", "Socks"],
      bags: ["Waist Pouch"],
      "sports-gifts": ["Football", "Wrist Bands"],
    },
    categories: ["footwear"],
  },
  {
    name: "jack-jones-ucb-2026",
    products: (p) => p.id >= 30301 && p.id <= 30426,
    subcategories: { apparels: ["Formal Shirts", "Blazers", "Neck Ties"] },
    categories: [],
  },
  {
    name: "marks-spencer-new-year-2026",
    products: (p) => p.id >= 30501 && p.id <= 30545,
    subcategories: { "diary-notebooks": ["Power Bank Diaries"] },
    categories: [],
  },
  {
    name: "boat-scott-2026",
    products: (p) => p.id >= 30601 && p.id <= 30672,
    subcategories: { "electrical-gadgets": ["Earbuds", "Neckbands", "Soundbars", "Party Speakers", "Smart Rings & Trackers"] },
    categories: [],
  },
  {
    name: "american-tourister-apparel-2026",
    products: (p) => p.id >= 30701 && p.id <= 30847,
    subcategories: {
      bags: ["Kids Luggage", "Travel Pillows"],
      apparels: ["Casual Shirts", "Jeans", "Sunglasses"],
    },
    categories: [],
  },
];

const CATALOG_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "catalog.json");
const markerId = (addition) => `_added:${addition.name}`;
const defaultCategory = (id) => DEFAULT_SITE_CONTENT.giftingCategories.find((c) => c.id === id);

/** Every step can be repeated safely, so a server that stops halfway is finished by the next one. */
const applyAddition = async (addition, { collection, meta }) => {
  const catalog = collection("catalog");
  const products = JSON.parse(fs.readFileSync(CATALOG_FILE, "utf8")).filter(addition.products);

  const existing = await catalog.find({}, { projection: { pos: 1, "data.id": 1, "data.sku": 1 } }).toArray();
  const ids = new Set(existing.map((d) => String(d.data?.id)));
  const skus = new Set(existing.map((d) => String(d.data?.sku || "").toLowerCase()));
  const missing = products.filter((p) => !ids.has(String(p.id)) && !skus.has(p.sku.toLowerCase()));
  if (missing.length > 0) {
    const first = Math.min(0, ...existing.map((d) => d.pos));
    await catalog.bulkWrite(
      missing.map((product, i) => ({
        updateOne: {
          filter: { _id: String(product.id) },
          update: { $setOnInsert: { pos: first - missing.length + i, data: product } },
          upsert: true,
        },
      })),
      { ordered: false }
    );
  }

  const content = collection("site_content");
  for (const [categoryId, names] of Object.entries(addition.subcategories)) {
    for (const name of names) {
      const subcategory = defaultCategory(categoryId).subcategories.find((s) => s.name === name);
      await content.updateOne(
        { _id: "site", "data.giftingCategories": { $elemMatch: { id: categoryId, "subcategories.name": { $ne: name } } } },
        { $push: { "data.giftingCategories.$.subcategories": subcategory } }
      );
    }
  }
  for (const id of addition.categories) {
    await content.updateOne(
      { _id: "site", "data.giftingCategories.0": { $exists: true }, "data.giftingCategories.id": { $ne: id } },
      { $push: { "data.giftingCategories": defaultCategory(id) } }
    );
  }

  // Undoing an older import would drop these products, so make those imports count as outdated.
  if (missing.length > 0) {
    await collection("catalog_meta").updateOne({ _id: "meta" }, { $inc: { "data.revision": 1 } });
  }
  // Every server reloads what changed.
  for (const store of ["catalog", "catalog_meta", "site_content"]) {
    await meta.updateOne({ _id: store }, { $inc: { version: 1 } }, { upsert: true });
  }
  await meta.updateOne({ _id: markerId(addition) }, { $set: { at: new Date() } }, { upsert: true });
  console.log(`[Persistence] Added ${missing.length} products from "${addition.name}".`);
};

/** Returns true when something was added. `done` holds the ids already in the meta collection. */
export const applyCatalogueAdditions = async (done, access) => {
  const waiting = ADDITIONS.filter((addition) => !done.has(markerId(addition)));
  for (const addition of waiting) await applyAddition(addition, access);
  return waiting.length > 0;
};

// The filter sidebar offers broader groups than the categories products are saved under.
// Keep this file the same as frontend/src/data/categoryGroups.js.
const text = (p) => [p.title, p.description, ...(Array.isArray(p.features) ? p.features : [])].join(" ");
const isApparel = (p) => p.category?.toLowerCase() === "apparels";
const isForWomen = (p) => /\b(women|ladies)/i.test(p.title || "");
const isUnisex = (p) => /\bunisex\b/i.test(text(p));
const isIn = (...names) => (p) => names.includes(p.category?.toLowerCase());

const GROUPS = {
  "men's clothing": (p) => isApparel(p) && !isForWomen(p),
  "women's clothing": (p) => isApparel(p) && (isForWomen(p) || isUnisex(p)),
  drinkware: isIn("bottles", "mugs"),
  "drinkware & gifts": isIn("bottles", "mugs", "gift sets"),
};

/** True when `category` is one of the groups above and the product belongs in it. */
export const matchesCategoryGroup = (product, category) =>
  Object.hasOwn(GROUPS, String(category).toLowerCase()) &&
  GROUPS[String(category).toLowerCase()](product);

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

// Catalogue products are all saved with the style "corporate", so their type decides the dress style.
const STYLE_TYPES = {
  casual: ["round neck", "polo t-shirt", "hoodies", "sweatshirts", "jackets", "casual shirts", "jeans", "casual shoes"],
  formal: ["formal shirts", "blazers", "neck ties"],
  gym: ["track pants", "track suits", "shorts", "sports shoes"],
};
const isWorn = isIn("apparels", "footwear");

/** True when the product belongs to the dress style. A style chosen in the admin panel wins over the type. */
export const matchesDressStyle = (product, style) => {
  const wanted = String(style).toLowerCase();
  const saved = product.style?.toLowerCase() || "corporate";
  if (saved !== "corporate" || wanted === "corporate") return saved === wanted;
  return (
    isWorn(product) &&
    Object.hasOwn(STYLE_TYPES, wanted) &&
    STYLE_TYPES[wanted].includes(product.subcategory?.toLowerCase())
  );
};

import { useEffect, useState } from "react";

// Products without a stock value count as in stock.
export const isOutOfStock = (product) => product?.inStock === false;

/** The product as it is now, or null if the admin removed it. Throws if the server can't be reached. */
export const fetchLiveProduct = async (id) => {
  const res = await fetch(`/api/products/${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  const data = await res.json();
  if (!res.ok || !data?.success || !data.product) throw new Error("Could not load the product.");
  return data.product;
};

/**
 * The bag and saved items keep a copy of each product from the day it was added.
 * Returns the ids that can't be ordered now, with the reason to show.
 */
export const useUnavailableProducts = (ids) => {
  const [unavailable, setUnavailable] = useState({});
  const key = [...new Set(ids.map(String))].sort().join(",");

  useEffect(() => {
    let cancelled = false;
    const list = key ? key.split(",") : [];
    Promise.all(
      list.map(async (id) => {
        try {
          const product = await fetchLiveProduct(id);
          if (!product) return [id, "No longer available"];
          return isOutOfStock(product) ? [id, "Out of stock"] : null;
        } catch {
          return null; // Unknown: the server checks again when the order is sent.
        }
      })
    ).then((rows) => {
      if (!cancelled) setUnavailable(Object.fromEntries(rows.filter(Boolean)));
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return unavailable;
};

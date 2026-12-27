import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CategoryProduct from "./CategoryProduct";
import { getNewArrivals, getBestSellers, fetchProductsSafe } from "../../../data/products";

// Read from the server, so stock, prices and removed products are up to date.
const loadFeatured = async (list) => {
  const res = await fetch(`/api/products/featured/${list}?limit=4`);
  const data = await res.json();
  if (!res.ok || !Array.isArray(data.products)) throw new Error("Could not load featured products.");
  return data.products;
};

const HomeCategory = ({
  title = "Considered Favourites",
  subtitle = "Discover the pieces customers return to.",
  filterType = "bestSeller", // "bestSeller" | "newArrival"
  category,
}) => {
  const showNew = filterType === "newArrival" || title.toLowerCase().includes("new");
  const [productList, setProductList] = useState(() => (showNew ? getNewArrivals(4) : getBestSellers(4)));

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      const inCategory = category ? await fetchProductsSafe(category) : [];
      const list = inCategory?.length > 0 ? inCategory.slice(0, 4) : await loadFeatured(showNew ? "new-arrivals" : "best-sellers");
      if (isMounted) setProductList(list);
    };
    load().catch((err) => console.warn(err.message)); // Offline: keep the built-in picks.
    return () => {
      isMounted = false;
    };
  }, [category, showNew]);

  if (productList.length === 0) return null;

  return (
    <div className="container home-category">
      <div className="home-category-header">
        <h2 className="category-heading title">{title}</h2>
        {subtitle && <p className="category-subheading">{subtitle}</p>}
      </div>

      <div className="grid-category-squares">
        {productList.map((product) => (
          <CategoryProduct key={product.id} {...product} />
        ))}
      </div>

      <div className="home-category-cta-row">
        <Link to="/products" className="btn-luxury btn-outline btn-category-view-all">
          View all products
        </Link>
      </div>
    </div>
  );
};

export default HomeCategory;

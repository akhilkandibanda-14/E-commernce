import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import AdminHeader from "./AdminHeader";
import { matchesCategoryGroup } from "../../data/categoryGroups";
import AdminRoute from "./AdminRoute";
import { getAdminApiUrl } from "../../utils/apiConfig";
import { fetchAllProducts } from "../../utils/fetchAllProducts";
import { isOutOfStock } from "../../utils/stock";

const LOAD_FAILED = "Could not reach the server. Check your connection and try again.";

// Two products share an id, so the SKU says which one is meant.
const productApiUrl = (p) =>
  getAdminApiUrl(`/api/products/${p.id}${p.sku ? `?sku=${encodeURIComponent(p.sku)}` : ""}`);

const AdminDashboard = () => {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState("all");
  const [selectedStock, setSelectedStock] = useState("all");
  const [selectedPrice, setSelectedPrice] = useState("all");
  const [busyProduct, setBusyProduct] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);
  const [catalogueReqCount, setCatalogueReqCount] = useState(0);

  const fetchCatalog = async () => {
    try {
      setLoading(true);
      setProducts(await fetchAllProducts());
    } catch (e) {
      console.error("Failed to load catalog", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
    if (token) {
      fetch(getAdminApiUrl("/api/catalogue-requests"), {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && d.requests) setCatalogueReqCount(d.requests.length);
        })
        .catch(() => {});
    }
  }, [token]);

  const showNotice = (message) => {
    setActionNotice({ type: "success", message });
    setTimeout(() => setActionNotice(null), 4000);
  };

  // Sends one change for one product and returns the server's answer, or null if it failed.
  const sendChange = async (product, options, url = productApiUrl(product)) => {
    setBusyProduct(product);
    try {
      const res = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) return data;
      alert(data.message || "The change could not be saved. Please try again.");
    } catch {
      alert(LOAD_FAILED);
    } finally {
      setBusyProduct(null);
    }
    return null;
  };

  const handleRemove = async (product) => {
    const question =
      `Remove "${product.title}" from the shop?\n\nThis can't be undone. ` +
      "If it will be available again later, mark it out of stock instead.";
    if (!window.confirm(question)) return;
    if (!(await sendChange(product, { method: "DELETE" }))) return;
    setProducts((prev) => prev.filter((p) => p !== product));
    showNotice(`"${product.title}" was removed from the shop.`);
  };

  const handleStockChange = async (product) => {
    const inStock = isOutOfStock(product);
    const data = await sendChange(product, { method: "PUT", body: JSON.stringify({ inStock }) });
    if (!data) return;
    setProducts((prev) => prev.map((p) => (p === product ? data.product : p)));
    showNotice(`"${product.title}" is now ${inStock ? "in stock" : "out of stock"}.`);
  };

  const handleRemoveListed = async (listed) => {
    const count = `${listed.length} product${listed.length === 1 ? "" : "s"}`;
    const question =
      `Remove ${count} from the shop?\n\nThis removes every product in the filtered list, ` +
      `and ${products.length - listed.length} will stay. This can't be undone.`;
    if (!window.confirm(question)) return;
    const body = JSON.stringify({ products: listed.map(({ id, sku }) => ({ id, sku })) });
    const url = getAdminApiUrl("/api/products/bulk-remove");
    if (!(await sendChange(listed, { method: "POST", body }, url))) return;
    const removed = new Set(listed);
    setProducts((prev) => prev.filter((p) => !removed.has(p)));
    showNotice(`${count} removed from the shop.`);
  };

  // Filtered products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      searchTerm.trim() === "" ||
      p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.subcategory?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "all" ||
      p.category?.toLowerCase() === selectedCategory.toLowerCase();

    const matchesSubcategory =
      selectedSubcategory === "all" ||
      p.subcategory?.toLowerCase() === selectedSubcategory.toLowerCase();

    const matchesStock =
      selectedStock === "all" || isOutOfStock(p) === (selectedStock === "out");

    const matchesPrice =
      selectedPrice === "all" || (Number(p.price) === 0) === (selectedPrice === "zero");

    return matchesSearch && matchesCategory && matchesSubcategory && matchesStock && matchesPrice;
  });

  // Unique categories for filter
  const categoriesList = ["all", ...new Set(products.map((p) => p.category?.toLowerCase()).filter(Boolean))];

  // Unique subcategories for filter
  const subcategoriesList = [
    "all",
    ...new Set(
      products
        .filter((p) => selectedCategory === "all" || p.category?.toLowerCase() === selectedCategory.toLowerCase())
        .map((p) => p.subcategory)
        .filter(Boolean)
    ),
  ];

  return (
    <AdminRoute>
      <div className="admin-page-layout">
        <AdminHeader />

        <main className="container admin-main-content">
          {/* Dashboard Header Bar */}
          <div className="admin-breadcrumb-bar">
            <div>
              <h1 className="admin-page-title">
                <i className="fa-solid fa-boxes-stacked"></i> Store Inventory & Products
              </h1>
              <p className="admin-page-desc">
                Review existing products, check inventory, monitor prices, and add new items.
              </p>
            </div>
            <div className="admin-header-actions" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link to="/admin/catalogue-requests" className="btn-admin-outline" style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                <i className="fa-solid fa-file-arrow-down" style={{ color: "var(--forest)" }}></i>
                <span>Catalogue Requests</span>
                {catalogueReqCount > 0 && (
                  <span style={{ background: "var(--forest)", color: "#fff", padding: "1px 7px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>
                    {catalogueReqCount}
                  </span>
                )}
              </Link>
              <Link to="/admin/import" className="btn-admin-outline">
                <i className="fa-solid fa-file-import"></i> Bulk Import
              </Link>
              <Link to="/admin/add-product" className="btn-admin-cta">
                <i className="fa-solid fa-plus-circle"></i> Add New Product
              </Link>
            </div>
          </div>

          {/* Action Notice Banner */}
          {actionNotice && (
            <div className={`admin-notice-banner ${actionNotice.type}`} role="status">
              <i className="fa-solid fa-circle-check"></i>
              <span>{actionNotice.message}</span>
            </div>
          )}

          {/* KPI Summary Cards */}
          <section className="admin-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-icon-wrap kpi-blue">
                <i className="fa-solid fa-box-open"></i>
              </div>
              <div className="kpi-content">
                <span className="kpi-label">Total Catalog Products</span>
                <span className="kpi-number">{products.length}</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon-wrap kpi-green">
                <i className="fa-solid fa-tags"></i>
              </div>
              <div className="kpi-content">
                <span className="kpi-label">Active Categories</span>
                <span className="kpi-number">{categoriesList.length - 1}</span>
              </div>
            </div>

            <Link to="/admin/catalogue-requests" className="kpi-card" style={{ textDecoration: "none", color: "inherit", cursor: "pointer" }}>
              <div className="kpi-icon-wrap kpi-amber">
                <i className="fa-solid fa-file-arrow-down"></i>
              </div>
              <div className="kpi-content">
                <span className="kpi-label">Catalogue Requests</span>
                <span className="kpi-number">{catalogueReqCount}</span>
              </div>
            </Link>

            <div className="kpi-card">
              <div className="kpi-icon-wrap kpi-purple">
                <i className="fa-solid fa-mug-hot"></i>
              </div>
              <div className="kpi-content">
                <span className="kpi-label">Drinkware & Gifts</span>
                <span className="kpi-number">
                  {products.filter((p) => matchesCategoryGroup(p, "drinkware & gifts")).length}
                </span>
              </div>
            </div>
          </section>

          {/* Catalog Management Section */}
          <section className="admin-catalog-panel">
            <div className="catalog-toolbar">
              <div className="search-box-admin">
                <i className="fa-solid fa-magnifying-glass"></i>
                <input
                  type="text"
                  placeholder="Search products by title, SKU, brand, or tag..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="clear-search-btn"
                    onClick={() => setSearchTerm("")}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="filter-controls-admin">
                <label htmlFor="cat-filter">Category:</label>
                <select
                  id="cat-filter"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedSubcategory("all");
                  }}
                  className="admin-select-filter"
                >
                  {categoriesList.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === "all" ? "All Categories" : cat.toUpperCase()}
                    </option>
                  ))}
                </select>

                {subcategoriesList.length > 1 && (
                  <>
                    <label htmlFor="subcat-filter">Subcategory:</label>
                    <select
                      id="subcat-filter"
                      value={selectedSubcategory}
                      onChange={(e) => setSelectedSubcategory(e.target.value)}
                      className="admin-select-filter"
                    >
                      {subcategoriesList.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub === "all" ? "All Subcategories" : sub}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                <label htmlFor="stock-filter">Stock:</label>
                <select
                  id="stock-filter"
                  value={selectedStock}
                  onChange={(e) => setSelectedStock(e.target.value)}
                  className="admin-select-filter"
                >
                  <option value="all">All</option>
                  <option value="in">In stock</option>
                  <option value="out">Out of stock</option>
                </select>

                <label htmlFor="price-filter">Price:</label>
                <select
                  id="price-filter"
                  value={selectedPrice}
                  onChange={(e) => setSelectedPrice(e.target.value)}
                  className="admin-select-filter"
                >
                  <option value="all">All</option>
                  <option value="zero">₹0</option>
                  <option value="priced">Not ₹0</option>
                </select>

                <button
                  type="button"
                  className="btn-refresh-admin"
                  onClick={fetchCatalog}
                  title="Reload catalog from backend"
                >
                  <i className={`fa-solid fa-arrows-rotate ${loading ? "fa-spin" : ""}`}></i>
                </button>
              </div>
            </div>

            {!loading && filteredProducts.length > 0 && filteredProducts.length < products.length && (
              <div className="catalog-bulk-bar">
                <span>
                  Showing {filteredProducts.length} of {products.length} products
                </span>
                <button
                  type="button"
                  className="btn-table-delete"
                  onClick={() => handleRemoveListed(filteredProducts)}
                  disabled={Boolean(busyProduct)}
                >
                  <i className="fa-solid fa-trash-can"></i> Remove{" "}
                  {filteredProducts.length === 1 ? "this product" : `these ${filteredProducts.length} products`}
                </button>
              </div>
            )}

            {/* Table */}
            {loading ? (
              <div className="admin-table-loading">
                <i className="fa-solid fa-circle-notch fa-spin"></i>
                <p>Loading catalog items...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="admin-table-empty">
                <i className="fa-solid fa-box-archive"></i>
                <h3>No products matched your criteria</h3>
                <p>Try clearing your search filters or add a new product.</p>
                <Link to="/admin/add-product" className="btn-admin-cta">
                  + Add First Product
                </Link>
              </div>
            ) : (
              <div className="admin-table-responsive">
                <table className="admin-table catalog-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category & Subcategory</th>
                      <th>Selling Price</th>
                      <th>M.R.P. / Discount</th>
                      <th>MOQ / Delivery</th>
                      <th>Rating</th>
                      <th>Stock</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => {
                      const discount = p.discountPercent || 0;
                      return (
                        <tr key={`${p.id}-${p.sku}`}>
                          <td>
                            <div className="product-cell-flex">
                              <img
                                src={p.image || p.img || (p.images && p.images[0]) || "/introImageCompressed.jfif"}
                                alt={p.title}
                                className="table-thumb"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = "/introImageCompressed.jfif";
                                }}
                              />
                              <div className="product-cell-meta">
                                <span className="product-table-title" title={p.title}>
                                  {p.title}
                                </span>
                                <div className="product-table-sub">
                                  <span className="sku-badge">{p.sku || `#${p.id}`}</span>
                                  {p.brand && <span className="brand-badge">{p.brand}</span>}
                                  {p.isNew && <span className="new-badge">NEW</span>}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td>
                            <div className="category-cell">
                              <span className="pill-category">{p.category}</span>
                              {p.subcategory && (
                                <span className="pill-subcategory" title={`Subcategory: ${p.subcategory}`}>
                                  <i className="fa-solid fa-layer-group"></i> {p.subcategory}
                                </span>
                              )}
                              {p.style && <span className="pill-style">{p.style}</span>}
                            </div>
                          </td>

                          <td>
                            <span className="price-bold">₹{p.price}</span>
                          </td>

                          <td>
                            {p.originalPrice && p.originalPrice > p.price ? (
                              <div className="discount-cell">
                                <span className="mrp-strikethrough">₹{p.originalPrice}</span>
                                <span className="discount-tag">-{discount}%</span>
                              </div>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>

                          <td>
                            <span className="moq-info">MOQ: {p.moq || 1}</span>
                            <span className="delivery-info">{p.deliveryDays || "3–5 Days"}</span>
                          </td>

                          <td>
                            <span className="rating-pill">
                              ★ {p.rating?.rate || "5.0"}
                              <small>({p.rating?.count || 1})</small>
                            </span>
                          </td>

                          <td>
                            <button
                              type="button"
                              className={`btn-table-stock ${isOutOfStock(p) ? "is-out" : ""}`}
                              onClick={() => handleStockChange(p)}
                              disabled={Boolean(busyProduct)}
                              aria-label={
                                isOutOfStock(p)
                                  ? `${p.title}: out of stock. Mark as in stock`
                                  : `${p.title}: in stock. Mark as out of stock`
                              }
                              title={isOutOfStock(p) ? "Mark as in stock" : "Mark as out of stock"}
                            >
                              <i className={`fa-solid ${isOutOfStock(p) ? "fa-toggle-off" : "fa-toggle-on"}`}></i>
                              {isOutOfStock(p) ? "Out of stock" : "In stock"}
                            </button>
                          </td>

                          <td style={{ textAlign: "right" }}>
                            <div className="table-action-btns">
                              <Link
                                to={`/products/${encodeURIComponent(p.category || "all")}/${p.id}`}
                                className="btn-table-view"
                                title="View live on storefront"
                                target="_blank"
                              >
                                <i className="fa-solid fa-arrow-up-right-from-square"></i>
                              </Link>
                              <Link
                                to={`/admin/edit-product/${encodeURIComponent(p.id)}`}
                                className="btn-table-view btn-table-edit"
                                title="Edit this product"
                                aria-label={`Edit ${p.title}`}
                              >
                                <i className="fa-solid fa-pen-to-square"></i>
                              </Link>
                              <button
                                type="button"
                                className="btn-table-delete"
                                title="Remove this product from the shop"
                                aria-label={`Remove ${p.title}`}
                                onClick={() => handleRemove(p)}
                                disabled={Boolean(busyProduct)}
                              >
                                <i className="fa-solid fa-trash-can"></i> Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </AdminRoute>
  );
};

export default AdminDashboard;

import { useEffect, useRef, useState, useMemo } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import CategoryProduct from "../Home/HomeCategory/CategoryProduct";
import FiltersSidebar from "./FiltersSidebar";
import LoadMoreProducts from "./LoadMoreProducts";
import Path from "./Path";
import { capitalize } from "../Helpers/Helpers";
import { fetchProductsSafe, getAllProducts, searchProducts } from "../../data/products";
import { matchesCategoryGroup, matchesDressStyle } from "../../data/categoryGroups";
import { fetchAllProducts } from "../../utils/fetchAllProducts";
import { STANDARDIZED_SIZES, normalizeSize } from "./SizeSelector";

const BATCH_SIZE = 24;
const DRESS_STYLES = ["casual", "formal", "party", "gym"];

// Kept until the page is reloaded, so going back from a product returns to the same place:
// the lists already downloaded, and how far each visit to this page had scrolled and filtered.
const loadedLists = new Map();
const savedViews = new Map();

const Products = () => {
  const location = useLocation();
  const params = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";
  const categoryQuery = searchParams.get("category") || params.category || "";
  const subcategoryQuery = searchParams.get("subcategory") || "";
  const styleQuery = searchParams.get("style") || "";
  const listKey = JSON.stringify([searchQuery, categoryQuery, subcategoryQuery, styleQuery]);

  const [savedView] = useState(() => savedViews.get(location.key));
  const [products, setProducts] = useState(() => loadedLists.get(listKey) || getAllProducts());
  const [loading, setLoading] = useState(false);
  const [price, setPrice] = useState(savedView?.appliedPrice || { min: 0, max: 2000 });
  const [appliedPrice, setAppliedPrice] = useState(savedView?.appliedPrice || { min: 0, max: 2000 });
  const [size, setSize] = useState(savedView?.appliedSize || []);
  const [appliedSize, setAppliedSize] = useState(savedView?.appliedSize || []);
  const [selectedStyle, setSelectedStyle] = useState(savedView?.selectedStyle || "");
  const [sortOption, setSortOption] = useState(savedView?.sortOption || "default");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(savedView?.visibleCount || BATCH_SIZE);
  const showFirstBatch = () => setVisibleCount(BATCH_SIZE);

  // Another category or search opened on this page. Done while rendering, so the list already
  // has its full height when the browser puts the scroll position back.
  const [visitKey, setVisitKey] = useState(location.key);
  if (visitKey !== location.key) {
    setVisitKey(location.key);
    setVisibleCount(savedViews.get(location.key)?.visibleCount || BATCH_SIZE);
    // A dress style picked in one list would leave the next one empty (there are no casual bottles).
    setSelectedStyle(savedViews.get(location.key)?.selectedStyle || styleQuery);
    if (loadedLists.has(listKey)) setProducts(loadedLists.get(listKey));
  }

  useEffect(() => {
    savedViews.set(location.key, { visibleCount, appliedPrice, appliedSize, selectedStyle, sortOption });
  }, [location.key, visibleCount, appliedPrice, appliedSize, selectedStyle, sortOption]);

  // Dynamic catalog max price safely derived from active catalog (baseline: 2000)
  const catalogMaxPrice = useMemo(() => {
    if (!products || products.length === 0) return 2000;
    const maxVal = Math.max(...products.map((p) => Number(p.price) || 0));
    return Math.max(2000, Math.ceil(maxVal / 100) * 100);
  }, [products]);

  // Only offer the dress styles this list has products for
  const availableStyles = useMemo(
    () => DRESS_STYLES.filter((style) => style === selectedStyle || products.some((p) => matchesDressStyle(p, style))),
    [products, selectedStyle]
  );

  // Determine if the current products view has items with apparel/standard sizes
  const hasSizedProducts = useMemo(() => {
    return products.some((p) => {
      if (!p.sizes || p.sizes.length === 0) return false;
      return p.sizes.some((s) => {
        const norm = normalizeSize(s);
        return STANDARDIZED_SIZES.includes(norm);
      });
    });
  }, [products]);

  // Adjust default max if catalog dynamically requires a higher range
  // (not for a price range the customer chose before opening a product and coming back)
  const adjustedForMaxRef = useRef(savedView ? catalogMaxPrice : null);
  useEffect(() => {
    if (adjustedForMaxRef.current === catalogMaxPrice) return;
    adjustedForMaxRef.current = catalogMaxPrice;
    setPrice((prev) => ({
      min: prev.min,
      max: prev.max === 2000 || prev.max === 500 ? catalogMaxPrice : Math.max(prev.max, catalogMaxPrice),
    }));
    setAppliedPrice((prev) => ({
      min: prev.min,
      max: prev.max === 2000 || prev.max === 500 ? catalogMaxPrice : Math.max(prev.max, catalogMaxPrice),
    }));
  }, [catalogMaxPrice]);

  // Synchronize style query from URL
  useEffect(() => {
    if (styleQuery) {
      setSelectedStyle(styleQuery);
    }
  }, [styleQuery]);

  // Load products when category, subcategory, search, or style changes
  useEffect(() => {
    // A list seen before shows at once and is refreshed quietly.
    setLoading(!loadedLists.has(listKey));
    let isCancelled = false;

    const query = {};
    if (searchQuery) query.search = searchQuery;
    if (categoryQuery && categoryQuery !== "all") query.category = categoryQuery;
    if (subcategoryQuery && subcategoryQuery !== "all") query.subcategory = subcategoryQuery;
    if (styleQuery && styleQuery !== "all") query.style = styleQuery;

    fetchAllProducts(query)
      .then((items) => {
        loadedLists.set(listKey, items);
        if (!isCancelled) setProducts(items);
      })
      .catch(() => {
        // Offline: keep a list that was already loaded.
        if (!isCancelled && !loadedLists.has(listKey)) {
          if (searchQuery) {
            setProducts(searchProducts(searchQuery));
          } else {
            const targetCategory = categoryQuery || styleQuery || "all";
            fetchProductsSafe(targetCategory)
              .then((p) => {
                if (!isCancelled) setProducts(p || getAllProducts());
              })
              .catch(() => {
                if (!isCancelled) setProducts(getAllProducts());
              });
          }
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [listKey, categoryQuery, subcategoryQuery, searchQuery, styleQuery]);

  // Prevent scroll when filter drawer is open on mobile
  useEffect(() => {
    if (isFilterOpen) {
      document.body.classList.add("body-noscroll");
    } else {
      document.body.classList.remove("body-noscroll");
    }
    return () => {
      document.body.classList.remove("body-noscroll");
    };
  }, [isFilterOpen]);

  const handlePriceEnter = (min, max) => {
    const numMin = min === "" ? 0 : Math.max(0, Number(min) || 0);
    const numMax = max === "" ? catalogMaxPrice : Number(max) || catalogMaxPrice;
    setPrice({ min: numMin, max: numMax });
  };

  const isSizeActive = (sizeOption) => {
    const norm = normalizeSize(sizeOption);
    return size.some((s) => normalizeSize(s) === norm) ? "size-active" : "";
  };

  const handleSizeClick = (newSize) => {
    const norm = normalizeSize(newSize);
    if (size.some((s) => normalizeSize(s) === norm)) {
      setSize(size.filter((s) => normalizeSize(s) !== norm));
    } else {
      setSize([...size, norm]);
    }
  };

  const handleFilterClick = () => {
    setAppliedPrice(price);
    setAppliedSize(size);
    showFirstBatch();
  };

  // The category can be part of the address (/products/bottles), so clearing it needs the plain list page.
  const openList = (next = new URLSearchParams()) => navigate({ pathname: "/products", search: next.toString() });

  const clearAllFilters = () => {
    setPrice({ min: 0, max: catalogMaxPrice });
    setAppliedPrice({ min: 0, max: catalogMaxPrice });
    setSize([]);
    setAppliedSize([]);
    setSelectedStyle("");
    if (searchQuery || styleQuery) {
      setSearchParams({});
    }
    showFirstBatch();
  };

  // Filter predicate
  const productsFilterFn = (product) => {
    const numPrice = Number(product.price);
    // If appliedPrice.max is at or above catalog ceiling, allow products at or above to remain discoverable
    const matchesPrice =
      numPrice >= appliedPrice.min &&
      (appliedPrice.max >= catalogMaxPrice ? true : numPrice <= appliedPrice.max);

    const matchesSize =
      appliedSize.length === 0 ||
      (product.sizes &&
        product.sizes.some((s) => {
          const norm = normalizeSize(s);
          return appliedSize.some((as) => normalizeSize(as) === norm);
        })) ||
      (product.size &&
        appliedSize.some((as) => normalizeSize(as) === normalizeSize(product.size)));

    const matchesStyle =
      !selectedStyle || matchesDressStyle(product, selectedStyle);

    return matchesPrice && matchesSize && matchesStyle;
  };

  // Filter and sort products (proper top-level useMemo hook)
  const filteredProducts = useMemo(() => {
    let result = products.filter(productsFilterFn);

    // Apply category & subcategory filters locally as safety net
    if (categoryQuery && categoryQuery !== "all") {
      const cat = categoryQuery.toLowerCase();
      // Gift sets name their contents ("Diary, Pen & Bottle"), and "Bottle Green" is a shirt colour,
      // so these only belong to their own category.
      const titleCounts = (p) => !["gift sets", "apparels"].includes(p.category?.toLowerCase());
      result = result.filter(
        (p) =>
          p.category?.toLowerCase() === cat ||
          matchesCategoryGroup(p, cat) ||
          p.style?.toLowerCase() === cat ||
          (cat === "bottles" && (p.category?.toLowerCase().includes("bottle") || (titleCounts(p) && p.title?.toLowerCase().includes("bottle")))) ||
          (cat === "mugs" && (p.category?.toLowerCase().includes("mug") || (titleCounts(p) && p.title?.toLowerCase().includes("mug"))))
      );
    }

    if (subcategoryQuery && subcategoryQuery !== "all") {
      const sub = subcategoryQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.subcategory?.toLowerCase() === sub ||
          p.subcategory?.toLowerCase().includes(sub) ||
          p.title?.toLowerCase().includes(sub) ||
          p.description?.toLowerCase().includes(sub)
      );
    }

    if (sortOption === "price-low") {
      result = [...result].sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortOption === "price-high") {
      result = [...result].sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortOption === "rating") {
      result = [...result].sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0));
    } else if (sortOption === "newest") {
      result = [...result].sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    }

    return result;
  }, [products, appliedPrice, appliedSize, selectedStyle, sortOption, catalogMaxPrice, categoryQuery, subcategoryQuery]);

  // The batches loaded so far
  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  // Title generation
  const pageTitle = useMemo(() => {
    if (subcategoryQuery && (categoryQuery || params.category)) {
      return `${capitalize(categoryQuery || params.category)} — ${subcategoryQuery}`;
    }
    if (subcategoryQuery) return `${subcategoryQuery} Collection`;
    if (categoryQuery && categoryQuery !== "all") return `${capitalize(categoryQuery)} Collection`;
    if (searchQuery) return `Search: "${searchQuery}"`;
    if (selectedStyle) return `${capitalize(selectedStyle)} Collection`;
    if (params.category) return capitalize(params.category);
    return "All Products";
  }, [categoryQuery, subcategoryQuery, searchQuery, selectedStyle, params.category]);

  return (
    <main id="main-content" className="products-container products-page">
      <Path
        path={[
          {
            route: "All Products",
            link: "/products",
          },
          ...(categoryQuery && categoryQuery !== "all"
            ? [
                {
                  route: capitalize(categoryQuery),
                  link: `/products?category=${encodeURIComponent(categoryQuery)}`,
                },
              ]
            : []),
          ...(subcategoryQuery
            ? [
                {
                  route: subcategoryQuery,
                  link: `/products?category=${encodeURIComponent(categoryQuery || "")}&subcategory=${encodeURIComponent(subcategoryQuery)}`,
                },
              ]
            : []),
        ]}
      />
      <div className="container products-flex products-container-grid">
        <FiltersSidebar
          handleSizeClick={handleSizeClick}
          handleFilterClick={handleFilterClick}
          isSizeActive={isSizeActive}
          isFilterOpen={isFilterOpen}
          setIsFilterOpen={setIsFilterOpen}
          handlePriceEnter={handlePriceEnter}
          price={price}
          setPrice={setPrice}
          selectedStyle={selectedStyle}
          stylesList={availableStyles}
          setSelectedStyle={(style) => {
            setSelectedStyle(style);
            if (styleQuery) {
              // The style came with the address, so the list itself has to change.
              const next = new URLSearchParams(searchParams);
              if (style) next.set("style", style);
              else next.delete("style");
              setSearchParams(next);
            }
            showFirstBatch();
          }}
          clearAllFilters={clearAllFilters}
          catalogMaxPrice={catalogMaxPrice}
          showSizeFilter={hasSizedProducts}
        />
        <div className="products-column">
          <div className="products-heading-flex">
            <div>
              <h1 className="title">{pageTitle}</h1>
              <div className="active-cat-subcat-pills" style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px", alignItems: "center" }}>
                {categoryQuery && categoryQuery !== "all" && (
                  <span className="active-filter-badge" style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(36, 75, 60, 0.08)", color: "var(--forest)", padding: "4px 10px", border: "1px solid rgba(36, 75, 60, 0.2)", borderRadius: "14px", fontSize: "12px", fontWeight: "600" }}>
                    <i className="fa-solid fa-shapes"></i> Category: <strong>{capitalize(categoryQuery)}</strong>
                    <button
                      type="button"
                      onClick={() => {
                        const next = new URLSearchParams(searchParams);
                        next.delete("category");
                        openList(next);
                      }}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "var(--forest)", padding: "0 2px", fontWeight: "700" }}
                      title="Clear category filter"
                    >
                      ✕
                    </button>
                  </span>
                )}
                {subcategoryQuery && (
                  <span className="active-filter-badge subcategory-badge" style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "var(--forest)", color: "var(--paper)", padding: "4px 10px", borderRadius: "14px", fontSize: "12px", fontWeight: "600", boxShadow: "0 2px 6px rgba(36, 75, 60, 0.2)" }}>
                    <i className="fa-solid fa-tag"></i> Subcategory: <strong>{subcategoryQuery}</strong>
                    <button
                      type="button"
                      onClick={() => {
                        const next = new URLSearchParams(searchParams);
                        next.delete("subcategory");
                        setSearchParams(next);
                      }}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "var(--paper)", padding: "0 2px", fontWeight: "700" }}
                      title="Clear subcategory filter"
                    >
                      ✕
                    </button>
                  </span>
                )}
                {(searchQuery || (categoryQuery && categoryQuery !== "all") || subcategoryQuery) && (
                  <button
                    onClick={() => openList()}
                    className="btn-clear-search"
                    style={{ fontSize: "12px", color: "var(--ribbon)", background: "none", border: "none", cursor: "pointer", fontWeight: "600", textDecoration: "underline" }}
                  >
                    Clear all filters ✕
                  </button>
                )}
              </div>
            </div>
            <div className="products-sort">
              <button
                onClick={() => setIsFilterOpen((prevState) => !prevState)}
                aria-label="open filters"
                className="btn-search btn-filters-mobile"
              >
                <img
                  src="/filterIconEnabled.png"
                  width="32"
                  height="32"
                  alt="filter"
                />
              </button>
              <p className="text--sm text--gray products-number">
                Showing {visibleProducts.length} of {filteredProducts.length} products
              </p>
              <div
                className="dropdown-sort-container"
                onBlur={(e) =>
                  !e.currentTarget.contains(e.relatedTarget) &&
                  setIsSortOpen(false)
                }
              >
                <button
                  onClick={() => setIsSortOpen((prev) => !prev)}
                  className="btn-dropdown-sort"
                >
                  Sort By:{" "}
                  {sortOption === "price-low"
                    ? "Lowest Price"
                    : sortOption === "price-high"
                    ? "Highest Price"
                    : sortOption === "rating"
                    ? "Top Rated"
                    : sortOption === "newest"
                    ? "Newest"
                    : "Featured"}
                  <i className="fa-solid fa-chevron-down" style={{ marginLeft: "6px" }}></i>
                </button>
                <div className={`dropdown-sort ${isSortOpen ? "open" : ""}`}>
                  <ul className="dropdown-sort-list">
                    <li>
                      <button
                        className="btn-dropdown-sort"
                        onClick={() => {
                          setSortOption("default");
                          showFirstBatch();
                          setIsSortOpen(false);
                        }}
                      >
                        Featured
                      </button>
                    </li>
                    <li>
                      <button
                        className="btn-dropdown-sort"
                        onClick={() => {
                          setSortOption("newest");
                          showFirstBatch();
                          setIsSortOpen(false);
                        }}
                      >
                        Newest Arrivals
                      </button>
                    </li>
                    <li>
                      <button
                        className="btn-dropdown-sort"
                        onClick={() => {
                          setSortOption("price-low");
                          showFirstBatch();
                          setIsSortOpen(false);
                        }}
                      >
                        Lowest Price
                      </button>
                    </li>
                    <li>
                      <button
                        className="btn-dropdown-sort"
                        onClick={() => {
                          setSortOption("price-high");
                          showFirstBatch();
                          setIsSortOpen(false);
                        }}
                      >
                        Highest Price
                      </button>
                    </li>
                    <li>
                      <button
                        className="btn-dropdown-sort"
                        onClick={() => {
                          setSortOption("rating");
                          showFirstBatch();
                          setIsSortOpen(false);
                        }}
                      >
                        Top Rated
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="products-loading">
              <p>Loading curated products...</p>
            </div>
          ) : visibleProducts.length > 0 ? (
            <div className="products-list">
              {/* Two products share an id, so the position is part of the key. */}
              {visibleProducts.map((product, index) => (
                <CategoryProduct key={`${product.id}-${index}`} {...product} />
              ))}
            </div>
          ) : (
            <div className="products-empty-state">
              <i className="fa-solid fa-shirt" style={{ fontSize: "3rem", color: "var(--line-strong)", marginBottom: "1rem" }}></i>
              <h2>No products matched your filter</h2>
              <p className="text--gray">Try clearing some filters or searching for something else.</p>
              <button
                onClick={() => {
                  clearAllFilters();
                  openList();
                }}
                className="btn-pill btn-black"
                style={{ marginTop: "1rem" }}
              >
                Reset All Filters
              </button>
            </div>
          )}

          {!loading && (
            <LoadMoreProducts
              shown={visibleProducts.length}
              total={filteredProducts.length}
              batchSize={BATCH_SIZE}
              onLoadMore={() => setVisibleCount((count) => count + BATCH_SIZE)}
            />
          )}
        </div>
      </div>
    </main>
  );
};

export default Products;

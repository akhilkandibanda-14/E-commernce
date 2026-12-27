import { useEffect, useRef } from "react";

// Batches that load by themselves while scrolling before the "Show more" button appears.
// The pause keeps the footer (contact details, policies) reachable on a long list.
const AUTO_BATCHES = 4;

const LoadMoreProducts = ({ shown, total, batchSize, onLoadMore }) => {
  const endRef = useRef(null);
  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;

  const hasMore = shown < total;
  const needsClick = hasMore && shown % (batchSize * AUTO_BATCHES) === 0;
  const loadsOnScroll = hasMore && !needsClick;

  // Runs again after every batch, so a tall screen keeps loading until it is full.
  useEffect(() => {
    if (!loadsOnScroll) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onLoadMoreRef.current();
      },
      { rootMargin: "0px 0px 800px 0px" }
    );
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [loadsOnScroll, shown]);

  // The button goes away after a click, so move keyboard focus to the first new product.
  const focusFromRef = useRef(null);
  useEffect(() => {
    if (focusFromRef.current === null) return;
    const links = document.querySelectorAll(".products-list .product-title-link");
    links[focusFromRef.current]?.focus({ preventScroll: true });
    focusFromRef.current = null;
  }, [shown]);

  if (total <= batchSize) return null;

  return (
    <div className="load-more" ref={endRef}>
      <p className="load-more-count" role="status">
        {hasMore ? `You've seen ${shown} of ${total} products` : `You've seen all ${total} products`}
      </p>
      {needsClick && (
        <button
          type="button"
          className="btn-pill btn-black"
          onClick={() => {
            focusFromRef.current = shown;
            onLoadMore();
          }}
        >
          Show more products
        </button>
      )}
    </div>
  );
};

export default LoadMoreProducts;

// First, last and the pages around the current one, so long lists still fit on one row.
const getPageItems = (active, total) => {
  const items = [];
  for (let page = 1; page <= total; page++) {
    if (page === 1 || page === total || Math.abs(page - active) <= 1) {
      items.push(page);
    } else if (typeof items[items.length - 1] === "number") {
      items.push(`gap-${page}`);
    }
  }
  return items;
};

const PaginationButtons = ({activePage, setActivePage, products, PRODUCTS_NUMBER, productsFilterFn}) => {
    const totalPages = Math.ceil((products || []).filter(productsFilterFn).length / PRODUCTS_NUMBER);

    return (
        <div className="pages-list-container">
            <button
              disabled={activePage === 1}
              className="change-page"
              onClick={() => setActivePage((prevPage) => prevPage - 1)}
            >
              <span>
                <i
                  className="fa-solid fa-arrow-left fa-lg arrow"
                  
                ></i>
              </span>
              Previous
            </button>
            <ol className="pages-list">
              {getPageItems(activePage, totalPages).map((item) =>
                typeof item === "string" ? (
                  <li key={item} className="page-gap" aria-hidden="true">…</li>
                ) : (
                  <li key={item}>
                    <button
                      className={`page-number ${activePage === item ? "page-number-active" : ""}`}
                      aria-label={`Page ${item}`}
                      aria-current={activePage === item ? "page" : undefined}
                      onClick={() => setActivePage(item)}
                    >
                      {item}
                    </button>
                  </li>
                )
              )}
            </ol>
            <button
              disabled={activePage >= totalPages}
              className="change-page"
              onClick={() => setActivePage((prevPage) => prevPage + 1)}
            >
              Next
              <span>
                <i className="fa-solid fa-arrow-right fa-lg arrow"></i>
              </span>
            </button>
          </div>
    )
}

export default PaginationButtons;
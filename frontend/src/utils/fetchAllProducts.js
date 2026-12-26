// The products API returns at most 100 items per request, so load every page.
const PAGE_SIZE = 100;

const fetchPage = async (query, page) => {
  const params = new URLSearchParams(query);
  params.set("limit", String(PAGE_SIZE));
  params.set("page", String(page));
  const res = await fetch(`/api/products?${params.toString()}`);
  if (!res.ok) throw new Error("Catalog API error");
  const data = await res.json();
  if (!data?.success || !Array.isArray(data.products)) throw new Error("Invalid catalog response");
  return data;
};

export const fetchAllProducts = async (query = {}) => {
  const first = await fetchPage(query, 1);
  const totalPages = Number(first.totalPages) || 1;
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => fetchPage(query, i + 2))
  );
  return [first, ...rest].flatMap((d) => d.products);
};

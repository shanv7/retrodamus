const GAMMA_BASE = 'https://gamma-api.polymarket.com';
const CLOB_BASE = 'https://clob.polymarket.com';
const PAGE_SIZE = 100;
const MAX_PAGES = 5;

/**
 * Fetch closed markets from GAMMA API (5 pages of 100 = 500 markets).
 * @returns {Promise<Array>} Raw market objects
 */
export async function fetchClosedMarkets() {
  const all = [];
  for (let offset = 0; offset < MAX_PAGES * PAGE_SIZE; offset += PAGE_SIZE) {
    const url = `${GAMMA_BASE}/markets?closed=true&limit=${PAGE_SIZE}&offset=${offset}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`GAMMA API error: ${res.status}`);
    const page = await res.json();
    all.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return all;
}

/**
 * Fetch price history for a token from CLOB API. Use first point (by time) as entry price.
 * @param {string} tokenId - YES token ID (first in clobTokenIds for binary market)
 * @returns {Promise<{ entryPrice: number } | null>} Entry price or null if no history
 */
export async function fetchPriceHistory(tokenId) {
  const url = `${CLOB_BASE}/prices-history?market=${tokenId}&interval=max`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const history = data?.history;
  if (!Array.isArray(history) || history.length === 0) return null;
  const sorted = [...history].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  const first = sorted[0];
  const p = first?.p;
  if (p == null || typeof p !== 'number') return null;
  const entryPrice = Math.max(0.01, Math.min(0.99, p)); // clamp to valid range
  return { entryPrice };
}

/**
 * Throttle: run at most `concurrency` promises at a time.
 * @param {Array<T>} items
 * @param {number} concurrency
 * @param {function(T): Promise<R>} fn
 * @returns {Promise<R[]>}
 */
export async function throttleMap(items, concurrency, fn) {
  const results = [];
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const i = index++;
      results[i] = await fn(items[i]);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

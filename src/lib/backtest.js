/**
 * Parse outcomePrices and outcomes from GAMMA (JSON strings).
 * @param {object} m - Raw market
 * @returns {{ prices: number[], outcomes: string[] } | null}
 */
function parseOutcomes(m) {
  try {
    const pricesRaw = m.outcomePrices != null ? JSON.parse(m.outcomePrices) : [];
    const outcomesRaw = m.outcomes != null ? JSON.parse(m.outcomes) : [];
    const prices = pricesRaw.map((p) => parseFloat(String(p)));
    const outcomes = outcomesRaw.map((o) => String(o));
    return { prices, outcomes };
  } catch {
    return null;
  }
}

function isBinaryYesNo(outcomes) {
  return (
    Array.isArray(outcomes) &&
    outcomes.length === 2 &&
    outcomes[0] === 'Yes' &&
    outcomes[1] === 'No'
  );
}

/** Resolution: YES >= 0.95, NO <= 0.05, else ambiguous */
function getResolution(finalYesPrice) {
  if (finalYesPrice >= 0.95) return 'YES';
  if (finalYesPrice <= 0.05) return 'NO';
  return null;
}

function getVolumeNum(m) {
  if (m.volumeNum != null && typeof m.volumeNum === 'number') return m.volumeNum;
  const v = m.volume;
  if (v == null) return 0;
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : 0;
}

function getDateMs(m) {
  const s = m.closedTime || m.endDate || m.updatedAt;
  if (!s) return 0;
  return new Date(s).getTime();
}

function getStartDateMs(m) {
  const s = m.createdAt || m.startDate || (m.events?.[0]?.startDate ?? m.events?.[0]?.creationDate);
  if (!s) return 0;
  return new Date(s).getTime();
}

/**
 * Filter to binary Yes/No markets with clear resolution (YES or NO).
 * @param {Array} markets - Raw GAMMA markets
 * @returns {Array}
 */
export function filterBinaryResolved(markets) {
  return markets.filter((m) => {
    const parsed = parseOutcomes(m);
    if (!parsed) return false;
    if (!isBinaryYesNo(parsed.outcomes)) return false;
    const res = getResolution(parsed.prices[0]);
    return res !== null;
  });
}

/**
 * Get YES token ID (first in clobTokenIds for binary market).
 * @param {object} m - Raw market
 * @returns {string | null}
 */
export function getYesTokenId(m) {
  try {
    const ids = JSON.parse(m.clobTokenIds || '[]');
    return ids[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * Filter and run backtest. Strategy options:
 * - yesPriceMin, yesPriceMax: 0-1 (fraction)
 * - volumeMin: null | 1000 | 10000 | 100000
 * - categoryKeyword: string (match in question/description)
 * - timeToResolutionDays: null | 7 | 30 | 90 (max days)
 * - betSize: number
 * @param {Array} markets - Raw GAMMA markets
 * @param {Array<{ marketId: string, entryPrice: number }>} entryPrices - From CLOB, keyed by market id
 * @param {object} strategy
 * @returns {{ results: Array, summary: object, skippedNoHistory: number }}
 */
export function runBacktest(markets, entryPrices, strategy) {
  const entryById = new Map(entryPrices.map((e) => [e.marketId, e.entryPrice]));
  const {
    yesPriceMin = 0,
    yesPriceMax = 1,
    volumeMin = null,
    categoryKeyword = '',
    timeToResolutionDays = null,
    betSize = 100,
  } = strategy;

  const keyword = (categoryKeyword || '').trim().toLowerCase();
  const volumeThreshold = volumeMin != null ? volumeMin : 0;
  const maxTtrMs = timeToResolutionDays != null ? timeToResolutionDays * 24 * 60 * 60 * 1000 : Infinity;

  let skippedNoHistory = 0;
  const rows = [];

  for (const m of markets) {
    const parsed = parseOutcomes(m);
    if (!parsed) continue;
    const { prices: finalPrices, outcomes } = parsed;
    if (!isBinaryYesNo(outcomes)) continue;

    const finalYes = finalPrices[0];
    const resolution = getResolution(finalYes);
    if (resolution === null) continue;

    const entryPrice = entryById.get(m.id);
    if (entryPrice == null || entryPrice <= 0 || entryPrice >= 1) {
      skippedNoHistory++;
      continue;
    }

    const vol = getVolumeNum(m);
    if (vol < volumeThreshold) continue;

    if (keyword) {
      const q = (m.question || '').toLowerCase();
      const d = (m.description || '').toLowerCase();
      if (!q.includes(keyword) && !d.includes(keyword)) continue;
    }

    const endMs = getDateMs(m);
    const startMs = getStartDateMs(m);
    if (startMs > 0 && endMs > 0 && maxTtrMs < Infinity) {
      if (endMs - startMs > maxTtrMs) continue;
    }

    const yesPct = entryPrice;
    if (yesPct < yesPriceMin || yesPct > yesPriceMax) continue;

    const won = resolution === 'YES';
    const profit = won ? betSize / entryPrice - betSize : -betSize;
    const dateStr = endMs ? new Date(endMs).toLocaleDateString() : '';

    rows.push({
      question: m.question || 'Unknown',
      entryPrice,
      outcome: resolution,
      profit,
      date: dateStr,
      dateMs: endMs,
    });
  }

  rows.sort((a, b) => a.dateMs - b.dateMs);

  let cumulative = 0;
  const withCumulative = rows.map((r, i) => {
    cumulative += r.profit;
    return { ...r, betIndex: i + 1, cumulative };
  });

  const totalWagered = rows.length * betSize;
  const totalPnl = rows.reduce((s, r) => s + r.profit, 0);
  const wins = rows.filter((r) => r.outcome === 'YES').length;
  const winRate = rows.length > 0 ? (wins / rows.length) * 100 : 0;
  const roi = totalWagered > 0 ? (totalPnl / totalWagered) * 100 : 0;
  const avgOdds = rows.length > 0
    ? rows.reduce((s, r) => s + r.entryPrice, 0) / rows.length
    : 0;

  return {
    results: withCumulative,
    summary: {
      totalBets: rows.length,
      winRate,
      totalPnl,
      roi,
      avgOddsAtEntry: avgOdds,
      totalWagered,
    },
    skippedNoHistory,
  };
}

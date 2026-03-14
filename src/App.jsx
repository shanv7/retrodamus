import { useState, useCallback } from 'react';
import StrategyPanel from './components/StrategyPanel';
import ResultsPanel from './components/ResultsPanel';
import { fetchClosedMarkets, fetchPriceHistory, throttleMap } from './lib/api';
import { filterBinaryResolved, getYesTokenId, runBacktest } from './lib/backtest';

const DEFAULT_STRATEGY = {
  yesPriceMin: 0,
  yesPriceMax: 1,
  volumeMin: null,
  categoryKeyword: '',
  timeToResolutionDays: null,
  betSize: 100,
};

const CONCURRENCY = 15;

export default function App() {
  const [strategy, setStrategy] = useState(DEFAULT_STRATEGY);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [summary, setSummary] = useState(null);
  const [skippedNoHistory, setSkippedNoHistory] = useState(0);
  const [error, setError] = useState(null);

  const runBacktestHandler = useCallback(async () => {
    setLoading(true);
    setResults(null);
    setSummary(null);
    setSkippedNoHistory(0);
    setError(null);
    try {
      const markets = await fetchClosedMarkets();
      const binaryResolved = filterBinaryResolved(markets);
      const tokenIds = binaryResolved.map((m) => ({ marketId: m.id, tokenId: getYesTokenId(m) }));
      const valid = tokenIds.filter((t) => t.tokenId);
      const entryPrices = [];
      const fetched = await throttleMap(valid, CONCURRENCY, async ({ marketId, tokenId }) => {
        const hist = await fetchPriceHistory(tokenId);
        return hist ? { marketId, entryPrice: hist.entryPrice } : null;
      });
      fetched.forEach((e) => {
        if (e) entryPrices.push(e);
      });
      const { results: res, summary: sum, skippedNoHistory: skipped } = runBacktest(
        binaryResolved,
        entryPrices,
        strategy
      );
      setResults(res);
      setSummary(sum);
      setSkippedNoHistory(skipped);
    } catch (err) {
      console.error(err);
      setError(err?.message || 'Failed to run backtest');
      setResults([]);
      setSummary(null);
      setSkippedNoHistory(0);
    } finally {
      setLoading(false);
    }
  }, [strategy]);

  const resetHandler = useCallback(() => {
    setResults(null);
    setSummary(null);
    setSkippedNoHistory(0);
    setError(null);
  }, []);

  const hasResults = results !== null;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      <header className="border-b border-gray-800 py-4 px-4">
        <h1 className="text-xl font-semibold">Retrodamus</h1>
        <p className="text-sm text-gray-400">Polymarket portfolio backtester</p>
      </header>
      <main className="p-4 flex flex-col lg:flex-row gap-4">
        <aside className="w-full lg:w-[30%] lg:min-w-[280px] shrink-0">
          <StrategyPanel
            strategy={strategy}
            onChange={setStrategy}
            onRun={runBacktestHandler}
            onReset={resetHandler}
            loading={loading}
            hasResults={hasResults}
          />
        </aside>
        <section className="flex-1 min-w-0">
          <ResultsPanel
            loading={loading}
            results={results}
            summary={summary}
            skippedNoHistory={skippedNoHistory}
            error={error}
          />
        </section>
      </main>
    </div>
  );
}

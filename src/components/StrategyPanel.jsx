import { useState } from 'react';

const VOLUME_OPTIONS = [
  { value: null, label: 'Any' },
  { value: 1000, label: '>$1K' },
  { value: 10000, label: '>$10K' },
  { value: 100000, label: '>$100K' },
];

const TTR_OPTIONS = [
  { value: null, label: 'Any' },
  { value: 7, label: '<7 days' },
  { value: 30, label: '<30 days' },
  { value: 90, label: '<90 days' },
];

export default function StrategyPanel({ strategy, onChange, onRun, onReset, loading, hasResults }) {
  const [yesMin, setYesMin] = useState(strategy.yesPriceMin * 100);
  const [yesMax, setYesMax] = useState(strategy.yesPriceMax * 100);

  const syncStrategy = (partial) => {
    const next = { ...strategy, ...partial };
    if (partial.yesPriceMin !== undefined) setYesMin(partial.yesPriceMin * 100);
    if (partial.yesPriceMax !== undefined) setYesMax(partial.yesPriceMax * 100);
    onChange(next);
  };

  const handleYesMin = (e) => {
    const v = Number(e.target.value) / 100;
    setYesMin(Number(e.target.value));
    onChange({ ...strategy, yesPriceMin: v, yesPriceMax: Math.max(v, strategy.yesPriceMax) });
  };
  const handleYesMax = (e) => {
    const v = Number(e.target.value) / 100;
    setYesMax(Number(e.target.value));
    onChange({ ...strategy, yesPriceMax: v, yesPriceMin: Math.min(v, strategy.yesPriceMin) });
  };

  return (
    <div className="bg-gray-800 rounded-lg p-5 shadow-lg">
      <h2 className="text-lg font-semibold text-gray-100 mb-4">Strategy</h2>

      <div className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Initial YES price range ({Math.round(yesMin)}% – {Math.round(yesMax)}%)
          </label>
          <div className="flex gap-2 items-center">
            <input
              type="range"
              min="0"
              max="100"
              value={yesMin}
              onChange={handleYesMin}
              className="flex-1 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <input
              type="range"
              min="0"
              max="100"
              value={yesMax}
              onChange={handleYesMax}
              className="flex-1 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Market volume minimum</label>
          <select
            value={strategy.volumeMin ?? ''}
            onChange={(e) => syncStrategy({ volumeMin: e.target.value === '' ? null : Number(e.target.value) })}
            className="w-full bg-gray-700 text-gray-100 border border-gray-600 rounded px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          >
            {VOLUME_OPTIONS.map((o) => (
              <option key={String(o.value)} value={o.value ?? ''}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Category keyword</label>
          <input
            type="text"
            placeholder="e.g. crypto, election, fed"
            value={strategy.categoryKeyword}
            onChange={(e) => syncStrategy({ categoryKeyword: e.target.value })}
            className="w-full bg-gray-700 text-gray-100 border border-gray-600 rounded px-3 py-2 placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Time to resolution</label>
          <select
            value={strategy.timeToResolutionDays ?? ''}
            onChange={(e) => syncStrategy({ timeToResolutionDays: e.target.value === '' ? null : Number(e.target.value) })}
            className="w-full bg-gray-700 text-gray-100 border border-gray-600 rounded px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          >
            {TTR_OPTIONS.map((o) => (
              <option key={String(o.value)} value={o.value ?? ''}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Fixed bet size ($)</label>
          <input
            type="number"
            min="1"
            step="1"
            value={strategy.betSize}
            onChange={(e) => syncStrategy({ betSize: Math.max(1, Number(e.target.value) || 100) })}
            className="w-full bg-gray-700 text-gray-100 border border-gray-600 rounded px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onRun}
            disabled={loading}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium rounded-lg transition"
          >
            {loading ? 'Running…' : 'Run Backtest'}
          </button>
          {hasResults && (
            <button
              type="button"
              onClick={onReset}
              disabled={loading}
              className="w-full py-2 px-4 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

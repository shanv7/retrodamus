import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export default function ResultsPanel({ loading, results, summary, skippedNoHistory, error }) {
  if (error) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 flex flex-col items-center justify-center min-h-[320px] text-red-400">
        <p className="text-center">{error}</p>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 flex items-center justify-center min-h-[320px]">
        <p className="text-gray-400">Fetching markets… Running backtest…</p>
      </div>
    );
  }

  if (!results || results.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 flex flex-col items-center justify-center min-h-[320px] text-gray-400">
        <p className="text-center">
          No markets matched your filters.
          {skippedNoHistory > 0 && ' (Some markets were excluded due to missing price history.)'}
        </p>
      </div>
    );
  }

  const { totalBets, winRate, totalPnl, roi, avgOddsAtEntry, totalWagered } = summary;
  const chartData = results.map((r) => ({ bet: r.betIndex, cumulative: r.cumulative }));

  return (
    <div className="bg-gray-800 rounded-lg p-5 shadow-lg flex flex-col gap-5">
      <h2 className="text-lg font-semibold text-gray-100">Results</h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-gray-700/50 rounded px-3 py-2">
          <p className="text-xs text-gray-400">Total bets</p>
          <p className="text-gray-100 font-medium">{totalBets}</p>
        </div>
        <div className="bg-gray-700/50 rounded px-3 py-2">
          <p className="text-xs text-gray-400">Win rate</p>
          <p className="text-gray-100 font-medium">{winRate.toFixed(1)}%</p>
        </div>
        <div className="bg-gray-700/50 rounded px-3 py-2">
          <p className="text-xs text-gray-400">Total P&L</p>
          <p className={`font-medium ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            ${totalPnl.toFixed(2)}
          </p>
        </div>
        <div className="bg-gray-700/50 rounded px-3 py-2">
          <p className="text-xs text-gray-400">ROI</p>
          <p className={`font-medium ${roi >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {roi.toFixed(1)}%
          </p>
        </div>
        <div className="bg-gray-700/50 rounded px-3 py-2">
          <p className="text-xs text-gray-400">Avg odds at entry</p>
          <p className="text-gray-100 font-medium">{(avgOddsAtEntry * 100).toFixed(0)}%</p>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="bet" stroke="#9ca3af" fontSize={12} />
            <YAxis stroke="#9ca3af" fontSize={12} tickFormatter={(v) => `$${v}`} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
              labelStyle={{ color: '#e5e7eb' }}
              formatter={([val]) => [`$${Number(val).toFixed(2)}`, 'Cumulative P&L']}
              labelFormatter={(bet) => `Bet #${bet}`}
            />
            <ReferenceLine y={0} stroke="#6b7280" strokeDasharray="3 3" />
            <Line
              type="monotone"
              dataKey="cumulative"
              stroke="#818cf8"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {skippedNoHistory > 0 && (
        <p className="text-xs text-gray-500">Markets without price history excluded: {skippedNoHistory}</p>
      )}

      <div className="overflow-auto max-h-80 border border-gray-700 rounded-lg">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-700/80 text-gray-300 sticky top-0">
            <tr>
              <th className="px-3 py-2 font-medium">Market Question</th>
              <th className="px-3 py-2 font-medium">Entry</th>
              <th className="px-3 py-2 font-medium">Outcome</th>
              <th className="px-3 py-2 font-medium">P&L</th>
              <th className="px-3 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr
                key={i}
                className={r.outcome === 'YES' ? 'bg-green-900/20' : 'bg-red-900/20'}
              >
                <td className="px-3 py-2 text-gray-200 max-w-xs truncate" title={r.question}>
                  {r.question}
                </td>
                <td className="px-3 py-2 text-gray-300">{(r.entryPrice * 100).toFixed(0)}%</td>
                <td className="px-3 py-2 text-gray-300">{r.outcome}</td>
                <td className={`px-3 py-2 font-medium ${r.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  ${r.profit.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-gray-400">{r.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

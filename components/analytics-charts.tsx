export type CountMetric = { label: string; count: number };
export type MonthlyMetric = { key: string; label: string; amountMinor: number };

export function lastTwelveMonths(monthlyValues: Map<string, number>, now = new Date()): MonthlyMetric[] {
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(date),
      amountMinor: monthlyValues.get(key) ?? 0
    };
  });
}

export function CountDistribution({ title, items, emptyMessage }: { title: string; items: CountMetric[]; emptyMessage: string }) {
  const maximum = Math.max(1, ...items.map((item) => item.count));
  return (
    <article className="analyticsCard">
      <h3>{title}</h3>
      {items.length === 0 ? <p className="analyticsEmpty">{emptyMessage}</p> : <ul className="analyticsBars">
        {items.map((item) => (
          <li key={item.label}>
            <div className="analyticsBarLabel"><span>{item.label}</span><strong>{item.count.toLocaleString()}</strong></div>
            <div aria-hidden="true" className="analyticsBarTrack"><span style={{ width: `${(item.count / maximum) * 100}%` }} /></div>
          </li>
        ))}
      </ul>}
    </article>
  );
}

export function MonthlyRevenueChart({ title, points, emptyMessage, unitLabel = "BDT", formatValue, note }: { title: string; points: MonthlyMetric[]; emptyMessage: string; unitLabel?: string; formatValue?: (value: number) => string; note?: string }) {
  const maximum = Math.max(1, ...points.map((point) => point.amountMinor));
  const renderValue = formatValue ?? ((value: number) => `${unitLabel} ${(value / 100).toLocaleString()}`);
  return (
    <article className="analyticsCard">
      <h3>{title}</h3>
      {points.length === 0 ? <p className="analyticsEmpty">{emptyMessage}</p> : <>
        <ol aria-label={`${title}, monthly values in ${unitLabel.toLowerCase()}`} className="monthlyRevenueChart">
          {points.map((point) => {
            const height = point.amountMinor > 0 ? Math.max(4, (point.amountMinor / maximum) * 100) : 2;
            return (
              <li aria-label={`${point.key}: ${renderValue(point.amountMinor)}`} key={point.key} title={`${point.key}: ${renderValue(point.amountMinor)}`}>
                <span className="monthlyRevenueBar" style={{ height: `${height}%` }} />
                <small>{point.label}</small>
              </li>
            );
          })}
        </ol>
        <p className="analyticsChartNote">{note ?? "Paid order amounts, grouped by order creation month."}</p>
      </>}
    </article>
  );
}

type DailyPoint = { day: string; views: number; visitors: number };

export function DailyChart({ daily, days }: { daily: DailyPoint[]; days: number }) {
  if (daily.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">No page views in this range yet.</p>
    );
  }

  const byDay = new Map(daily.map((d) => [d.day, d]));
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const series: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(end);
    dt.setUTCDate(end.getUTCDate() - i);
    const key = dt.toISOString().slice(0, 10);
    series.push(byDay.get(key) ?? { day: key, views: 0, visitors: 0 });
  }

  const rawMax = Math.max(...series.map((d) => d.views), 1);
  const step = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const maxViews = Math.ceil(rawMax / step) * step;
  const width = 720;
  const height = 240;
  const left = 36;
  const bottom = 24;
  const top = 8;
  const plotW = width - left - 8;
  const plotH = height - top - bottom;
  const slot = plotW / series.length;
  const barW = Math.min(Math.max(slot * 0.62, 3), 28);
  const ticks = [0, 0.5, 1].map((f) => Math.round(maxViews * f));
  const labelIdx = new Set([0, Math.floor((series.length - 1) / 2), series.length - 1]);
  const yOf = (v: number) => top + plotH - (plotH * v) / maxViews;

  return (
    <div>
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Daily page views (bars) and unique visitors (line)"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={width - 8} y1={yOf(t)} y2={yOf(t)} stroke="var(--border)" strokeWidth="1" />
            <text x={left - 6} y={yOf(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {t}
            </text>
          </g>
        ))}
        {series.map((d, i) => {
          const cx = left + slot * i + slot / 2;
          const h = (plotH * d.views) / maxViews;
          return (
            <g key={d.day}>
              <rect x={cx - barW / 2} y={top + plotH - h} width={barW} height={h} rx={3} fill="var(--brand-primary)" opacity={0.9}>
                <title>{`${d.day}: ${d.views} views, ${d.visitors} visitors`}</title>
              </rect>
              {labelIdx.has(i) ? (
                <text x={cx} y={height - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">
                  {d.day.slice(5)}
                </text>
              ) : null}
            </g>
          );
        })}
        <polyline
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="1.5"
          points={series.map((d, i) => `${left + slot * i + slot / 2},${yOf(d.visitors)}`).join(" ")}
        />
      </svg>
      <p className="mt-2 text-xs text-[var(--muted)]">Bars: page views. Line: unique visitors.</p>
      <table className="sr-only">
        <caption>Daily traffic</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>Views</th>
            <th>Unique visitors</th>
          </tr>
        </thead>
        <tbody>
          {daily.map((d) => (
            <tr key={d.day}>
              <td>{d.day}</td>
              <td>{d.views}</td>
              <td>{d.visitors}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export type DailyPoint = { day: string; views: number; visitors?: number };

export function fillDailySeries(
  daily: DailyPoint[],
  days: number,
  now = new Date(),
): DailyPoint[] {
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const end = new Date(now);
  end.setUTCHours(0, 0, 0, 0);
  const series: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(end);
    dt.setUTCDate(end.getUTCDate() - i);
    const key = dt.toISOString().slice(0, 10);
    series.push(byDay.get(key) ?? { day: key, views: 0, visitors: 0 });
  }
  return series;
}
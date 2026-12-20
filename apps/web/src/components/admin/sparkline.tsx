export function Sparkline({
  values,
  width = 80,
  height = 24,
  className,
}: {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
}) {
  const max = Math.max(...values, 1);
  const pts =
    values.length < 2
      ? `0,${height / 2} ${width},${height / 2}`
      : values
          .map((v, i) => {
            const x = (i / (values.length - 1)) * width;
            const y = height - (v / max) * (height - 4) - 2;
            return `${x},${y}`;
          })
          .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-hidden
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        points={pts}
        opacity={0.85}
      />
    </svg>
  );
}
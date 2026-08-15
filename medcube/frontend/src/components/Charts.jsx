// Lightweight, dependency-free SVG charts for the admin dashboard.

const PALETTE = ['#00386b', '#00b4a6', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981', '#ec4899', '#64748b'];

export function PieChart({ data, size = 180 }) {
  const total = data.reduce((s, d) => s + (d.value || 0), 0);
  if (total === 0) {
    return <div className="text-sm text-on-surface-variant py-8 text-center">No data</div>;
  }
  const radius = size / 2;
  const inner = radius * 0.6;
  const cx = radius;
  const cy = radius;
  let startAngle = -Math.PI / 2;

  const segments = data.map((d, i) => {
    const angle = (d.value / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;
    const x1 = cx + radius * Math.cos(startAngle);
    const y1 = cy + radius * Math.sin(startAngle);
    const x2 = cx + radius * Math.cos(endAngle);
    const y2 = cy + radius * Math.sin(endAngle);
    const x3 = cx + inner * Math.cos(endAngle);
    const y3 = cy + inner * Math.sin(endAngle);
    const x4 = cx + inner * Math.cos(startAngle);
    const y4 = cy + inner * Math.sin(startAngle);
    const large = angle > Math.PI ? 1 : 0;
    startAngle = endAngle;
    return {
      path: `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`,
      color: PALETTE[i % PALETTE.length],
      ...d,
    };
  });

  return (
    <div className="flex flex-col items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {segments.map((s, i) => (
          <path key={i} d={s.path} fill={s.color} />
        ))}
        <text x={cx} y={cy - 4} textAnchor="middle" className="fill-on-surface font-bold" fontSize="18">
          {total}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" className="fill-on-surface-variant" fontSize="11">
          Total
        </text>
      </svg>
      <ul className="w-full space-y-1">
        {segments.map((s, i) => (
          <li key={i} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm" style={{ background: s.color }} />
              <span className="text-on-surface capitalize">{s.label}</span>
            </span>
            <span className="font-semibold text-on-surface">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarChart({ data, height = 200 }) {
  const max = Math.max(1, ...data.map((d) => d.value || 0));
  return (
    <div className="flex items-end gap-3" style={{ height }}>
      {data.length === 0 && <p className="text-sm text-on-surface-variant m-auto">No data</p>}
      {data.map((d, i) => {
        const h = Math.max(4, (d.value / max) * (height - 30));
        return (
          <div key={i} className="flex flex-col items-center justify-end flex-1 min-w-0">
            <span className="text-xs font-semibold text-on-surface mb-1">₹{Math.round(d.value)}</span>
            <div
              className="w-full rounded-t-md"
              style={{ height: h, background: PALETTE[i % PALETTE.length] }}
              title={`${d.label}: ₹${d.value}`}
            />
            <span className="text-[10px] text-on-surface-variant mt-1 truncate w-full text-center">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

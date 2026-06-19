import { useState } from 'react';

/**
 * نمودار Area (مساحتی) با SVG خالص
 * مناسب برای نمایش فروش روزانه با gradient زیبا
 */
export default function AreaChart({ data, dataKey, labelKey, color = '#f59e0b', height = 200, formatValue, formatLabel }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-cafe-light/40">
        داده‌ای برای نمایش وجود ندارد
      </div>
    );
  }

  const values = data.map((d) => parseFloat(d[dataKey]) || 0);
  const maxValue = Math.max(...values, 1);
  const minValue = Math.min(...values, 0);

  const padding = { top: 20, right: 10, bottom: 40, left: 10 };
  const chartWidth = 100; // percentage
  const chartHeight = height - padding.top - padding.bottom;

  // Generate points for the area path
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * 100;
    const value = parseFloat(d[dataKey]) || 0;
    const y = chartHeight - ((value - minValue) / (maxValue - minValue || 1)) * chartHeight;
    return { x, y, value, label: d[labelKey], index: i };
  });

  // Create smooth curve path
  const createPath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

    let path = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cpx1 = prev.x + (curr.x - prev.x) / 3;
      const cpx2 = prev.x + (2 * (curr.x - prev.x)) / 3;
      path += ` C ${cpx1} ${prev.y}, ${cpx2} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    return path;
  };

  const linePath = createPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartHeight} L ${points[0].x} ${chartHeight} Z`;

  // Y-axis grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    y: chartHeight - ratio * chartHeight,
    value: minValue + ratio * (maxValue - minValue),
  }));

  return (
    <div className="w-full relative" style={{ height: `${height}px` }}>
      <svg
        viewBox={`0 0 ${chartWidth} ${height}`}
        preserveAspectRatio="none"
        className="w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={`areaGradient-${color.replace('#', '')}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <stop offset="100%" stopColor={color} stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {gridLines.map((line, i) => (
          <line
            key={i}
            x1="0"
            y1={line.y + padding.top}
            x2="100"
            y2={line.y + padding.top}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="0.2"
            strokeDasharray="1,1"
          />
        ))}

        {/* Area fill */}
        <path
          d={areaPath}
          fill={`url(#areaGradient-${color.replace('#', '')})`}
          transform={`translate(0, ${padding.top})`}
        />

        {/* Line */}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="0.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform={`translate(0, ${padding.top})`}
        />

        {/* Data points */}
        {points.map((point, i) => (
          <g key={i}>
            <circle
              cx={point.x}
              cy={point.y + padding.top}
              r={hoveredIndex === i ? 1.5 : 0.8}
              fill={color}
              stroke="white"
              strokeWidth="0.3"
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
            {/* Invisible larger hit area */}
            <circle
              cx={point.x}
              cy={point.y + padding.top}
              r="3"
              fill="transparent"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
          </g>
        ))}
      </svg>

      {/* X-axis labels */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2" style={{ height: '30px' }}>
        {data.map((d, i) => {
          // Show fewer labels if too many data points
          if (data.length > 7 && i % Math.ceil(data.length / 7) !== 0 && i !== data.length - 1) {
            return null;
          }
          return (
            <div
              key={i}
              className="text-[10px] text-cafe-light/40 text-center"
              style={{ width: `${100 / data.length}%` }}
            >
              {formatLabel ? formatLabel(d[labelKey]) : d[labelKey]}
            </div>
          );
        })}
      </div>

      {/* Tooltip */}
      {hoveredIndex !== null && points[hoveredIndex] && (
        <div
          className="absolute pointer-events-none z-10 bg-cafe-dark/90 backdrop-blur-sm border border-white/20 rounded-lg px-3 py-2 text-xs shadow-xl"
          style={{
            left: `${points[hoveredIndex].x}%`,
            top: `${((points[hoveredIndex].y + padding.top) / height) * 100}%`,
            transform: 'translate(-50%, -120%)',
          }}
        >
          <div className="text-cafe-light/60 text-[10px]">
            {formatLabel ? formatLabel(data[hoveredIndex][labelKey]) : data[hoveredIndex][labelKey]}
          </div>
          <div className="text-cafe-accent font-bold">
            {formatValue ? formatValue(points[hoveredIndex].value) : points[hoveredIndex].value.toLocaleString('fa-IR')}
          </div>
        </div>
      )}
    </div>
  );
}
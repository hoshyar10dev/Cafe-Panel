import { useState } from 'react';

/**
 * نمودار خطی (Line Chart) با SVG خالص
 * مناسب برای نمایش روند فروش سالانه
 */
export default function LineChart({ data, dataKey, labelKey, color = '#10b981', height = 200, formatValue, formatLabel, showDots = true, lineWidth = 2 }) {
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

  const padding = { top: 25, right: 10, bottom: 40, left: 10 };
  const chartHeight = height - padding.top - padding.bottom;

  // Generate points
  const points = data.map((d, i) => {
    const x = data.length === 1 ? 50 : (i / (data.length - 1)) * 100;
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

  // Y-axis grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    y: chartHeight - ratio * chartHeight,
    value: minValue + ratio * (maxValue - minValue),
  }));

  return (
    <div className="w-full relative" style={{ height: `${height}px` }}>
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* Glow filter for the line */}
          <filter id={`glow-${color.replace('#', '')}`}>
            <feGaussianBlur stdDeviation="0.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Grid lines */}
        {gridLines.map((line, i) => (
          <g key={i}>
            <line
              x1="0"
              y1={line.y + padding.top}
              x2="100"
              y2={line.y + padding.top}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="0.2"
              strokeDasharray="1,1"
            />
            <text
              x="1"
              y={line.y + padding.top - 1}
              fill="rgba(255,255,255,0.25)"
              fontSize="2.5"
              textAnchor="start"
            >
              {line.value >= 1000000
                ? `${(line.value / 1000000).toFixed(1)}M`
                : line.value >= 1000
                  ? `${(line.value / 1000).toFixed(0)}K`
                  : line.value.toFixed(0)}
            </text>
          </g>
        ))}

        {/* Vertical hover line */}
        {hoveredIndex !== null && (
          <line
            x1={points[hoveredIndex].x}
            y1={padding.top}
            x2={points[hoveredIndex].x}
            y2={chartHeight + padding.top}
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="0.3"
            strokeDasharray="1,1"
          />
        )}

        {/* Main line with glow */}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth={lineWidth * 0.3}
          strokeLinecap="round"
          strokeLinejoin="round"
          transform={`translate(0, ${padding.top})`}
          filter={`url(#glow-${color.replace('#', '')})`}
        />

        {/* Data points */}
        {showDots && points.map((point, i) => {
          const isHovered = hoveredIndex === i;
          return (
            <g key={i}>
              {/* Outer ring on hover */}
              {isHovered && (
                <circle
                  cx={point.x}
                  cy={point.y + padding.top}
                  r="2"
                  fill={color}
                  fillOpacity="0.2"
                  stroke={color}
                  strokeWidth="0.3"
                />
              )}
              {/* Main dot */}
              <circle
                cx={point.x}
                cy={point.y + padding.top}
                r={isHovered ? 1.2 : 0.7}
                fill={isHovered ? color : 'white'}
                stroke={color}
                strokeWidth="0.4"
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              {/* Invisible larger hit area */}
              <circle
                cx={point.x}
                cy={point.y + padding.top}
                r="4"
                fill="transparent"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            </g>
          );
        })}
      </svg>

      {/* X-axis labels */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2" style={{ height: '30px' }}>
        {data.map((d, i) => {
          if (data.length > 10 && i % Math.ceil(data.length / 10) !== 0 && i !== data.length - 1) {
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
          className="absolute pointer-events-none z-10 bg-cafe-dark/95 backdrop-blur-sm border border-white/20 rounded-lg px-3 py-2 text-xs shadow-xl"
          style={{
            left: `${points[hoveredIndex].x}%`,
            top: `${((points[hoveredIndex].y + padding.top) / height) * 100}%`,
            transform: 'translate(-50%, -130%)',
          }}
        >
          <div className="text-cafe-light/60 text-[10px]">
            {formatLabel ? formatLabel(data[hoveredIndex][labelKey]) : data[hoveredIndex][labelKey]}
          </div>
          <div className="font-bold" style={{ color }}>
            {formatValue ? formatValue(points[hoveredIndex].value) : points[hoveredIndex].value.toLocaleString('fa-IR')}
          </div>
        </div>
      )}
    </div>
  );
}
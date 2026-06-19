import { useState } from 'react';

/**
 * نمودار میله‌ای (Bar Chart) با SVG خالص
 * مناسب برای نمایش فروش ماهانه و مقایسه‌ای
 */
export default function BarChart({ data, dataKey, labelKey, color = '#3b82f6', height = 220, formatValue, formatLabel, barRadius = 4 }) {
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

  const padding = { top: 20, right: 5, bottom: 45, left: 5 };
  const chartHeight = height - padding.top - padding.bottom;
  const barGap = 2; // percentage gap between bars
  const barWidth = (100 - barGap * (data.length - 1)) / data.length;

  // Y-axis grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    y: chartHeight - ratio * chartHeight,
    value: ratio * maxValue,
  }));

  return (
    <div className="w-full relative" style={{ height: `${height}px` }}>
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className="w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={`barGradient-${color.replace('#', '')}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.9" />
            <stop offset="100%" stopColor={color} stopOpacity="0.5" />
          </linearGradient>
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

        {/* Bars */}
        {data.map((d, i) => {
          const value = parseFloat(d[dataKey]) || 0;
          const barHeight = (value / maxValue) * chartHeight;
          const x = i * (barWidth + barGap);
          const y = chartHeight - barHeight + padding.top;
          const isHovered = hoveredIndex === i;

          return (
            <g key={i}>
              {/* Bar shadow */}
              <rect
                x={x + 0.3}
                y={y + 0.5}
                width={barWidth}
                height={barHeight}
                rx={barRadius * 0.15}
                fill="rgba(0,0,0,0.2)"
              />
              {/* Bar */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={barRadius * 0.15}
                fill={isHovered ? color : `url(#barGradient-${color.replace('#', '')})`}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                style={{
                  filter: isHovered ? 'brightness(1.2)' : 'none',
                }}
              />
              {/* Value label on top of bar */}
              {isHovered && (
                <text
                  x={x + barWidth / 2}
                  y={y - 2}
                  fill="white"
                  fontSize="2.5"
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {formatValue ? formatValue(value) : value.toLocaleString('fa-IR')}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* X-axis labels */}
      <div className="absolute bottom-0 left-0 right-0 flex" style={{ height: '35px', padding: '0 5px' }}>
        {data.map((d, i) => {
          const showLabel = data.length <= 12 || i % Math.ceil(data.length / 12) === 0;
          if (!showLabel) return <div key={i} style={{ width: `${barWidth + barGap}%` }} />;
          return (
            <div
              key={i}
              className="text-[9px] text-cafe-light/40 text-center flex items-end justify-center"
              style={{ width: `${barWidth + barGap}%`, paddingBottom: '2px' }}
            >
              <span className="truncate">
                {formatLabel ? formatLabel(d[labelKey]) : d[labelKey]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Tooltip */}
      {hoveredIndex !== null && (
        <div
          className="absolute pointer-events-none z-10 bg-cafe-dark/95 backdrop-blur-sm border border-white/20 rounded-lg px-3 py-2 text-xs shadow-xl"
          style={{
            left: `${(hoveredIndex * (barWidth + barGap)) + barWidth / 2}%`,
            top: '10px',
            transform: 'translateX(-50%)',
          }}
        >
          <div className="text-cafe-light/60 text-[10px]">
            {formatLabel ? formatLabel(data[hoveredIndex][labelKey]) : data[hoveredIndex][labelKey]}
          </div>
          <div className="font-bold" style={{ color }}>
            {formatValue ? formatValue(values[hoveredIndex]) : values[hoveredIndex].toLocaleString('fa-IR')}
          </div>
        </div>
      )}
    </div>
  );
}
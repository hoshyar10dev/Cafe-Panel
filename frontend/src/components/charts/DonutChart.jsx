import { useState, useMemo } from 'react';

/**
 * نمودار دایره‌ای (Donut Chart) با SVG خالص
 * مناسب برای نمایش سهم دسته‌بندی‌ها و وضعیت سفارشات
 */
export default function DonutChart({ data, dataKey, labelKey, colors, formatValue, showLegend = true, showCenterLabel = false, centerLabel }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const defaultColors = [
    '#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6',
    '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
  ];

  const chartColors = colors || defaultColors;

  const { slices, total } = useMemo(() => {
    if (!data || data.length === 0) return { slices: [], total: 0 };

    const vals = data.map((d) => parseFloat(d[dataKey]) || 0);
    const sum = vals.reduce((s, v) => s + v, 0);

    if (sum === 0) return { slices: [], total: 0 };

    let angle = -90; // Start from top
    const computed = data.map((d, i) => {
      const value = vals[i];
      const percentage = (value / sum) * 100;
      const sliceAngle = (value / sum) * 360;
      const startAngle = angle;
      const endAngle = angle + sliceAngle;
      angle = endAngle;

      return {
        ...d,
        value,
        percentage,
        startAngle,
        endAngle,
        color: chartColors[i % chartColors.length],
        index: i,
      };
    });

    return { slices: computed, total: sum };
  }, [data, dataKey, chartColors]);

  if (!data || data.length === 0 || total === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-cafe-light/40">
        داده‌ای برای نمایش وجود ندارد
      </div>
    );
  }

  const size = 200;
  const center = size / 2;
  const outerRadius = 80;
  const innerRadius = 50; // Donut hole

  // Convert angle to SVG coordinates
  const polarToCartesian = (cx, cy, radius, angleDeg) => {
    const angleRad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(angleRad),
      y: cy + radius * Math.sin(angleRad),
    };
  };

  // Create arc path
  const createArcPath = (startAngle, endAngle, outerR, innerR) => {
    const start1 = polarToCartesian(center, center, outerR, startAngle);
    const end1 = polarToCartesian(center, center, outerR, endAngle);
    const start2 = polarToCartesian(center, center, innerR, endAngle);
    const end2 = polarToCartesian(center, center, innerR, startAngle);

    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

    return [
      `M ${start1.x} ${start1.y}`,
      `A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${end1.x} ${end1.y}`,
      `L ${start2.x} ${start2.y}`,
      `A ${innerR} ${innerR} 0 ${largeArcFlag} 0 ${end2.x} ${end2.y}`,
      'Z',
    ].join(' ');
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: `${size}px`, height: `${size}px` }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full">
          <defs>
            {slices.map((slice, i) => (
              <filter key={i} id={`shadow-${i}`}>
                <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.3" />
              </filter>
            ))}
          </defs>

          {/* Slices */}
          {slices.map((slice, i) => {
            const isHovered = hoveredIndex === i;
            const midAngle = (slice.startAngle + slice.endAngle) / 2;
            const hoverOffset = isHovered ? 5 : 0;
            const offsetPoint = polarToCartesian(0, 0, hoverOffset, midAngle);

            return (
              <g
                key={i}
                transform={`translate(${offsetPoint.x}, ${offsetPoint.y})`}
                className="transition-transform duration-200"
              >
                <path
                  d={createArcPath(slice.startAngle, slice.endAngle, outerRadius, innerRadius)}
                  fill={slice.color}
                  stroke="rgba(0,0,0,0.3)"
                  strokeWidth="1"
                  opacity={hoveredIndex !== null && !isHovered ? 0.5 : 1}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  filter={isHovered ? `url(#shadow-${i})` : undefined}
                />
              </g>
            );
          })}

          {/* Center label */}
          {showCenterLabel && (
            <g>
              <text
                x={center}
                y={center - 5}
                textAnchor="middle"
                fill="white"
                fontSize="14"
                fontWeight="bold"
              >
                {centerLabel || formatValue ? formatValue(total) : total.toLocaleString('fa-IR')}
              </text>
              <text
                x={center}
                y={center + 12}
                textAnchor="middle"
                fill="rgba(255,255,255,0.5)"
                fontSize="10"
              >
                مجموع
              </text>
            </g>
          )}
        </svg>

        {/* Tooltip */}
        {hoveredIndex !== null && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full pointer-events-none z-10 bg-cafe-dark/95 backdrop-blur-sm border border-white/20 rounded-lg px-3 py-2 text-xs shadow-xl whitespace-nowrap">
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: slices[hoveredIndex].color }}
              />
              <span className="text-cafe-light font-bold">
                {slices[hoveredIndex][labelKey]}
              </span>
            </div>
            <div className="text-cafe-light/70 mt-1">
              {formatValue ? formatValue(slices[hoveredIndex].value) : slices[hoveredIndex].value.toLocaleString('fa-IR')}
            </div>
            <div className="text-cafe-accent text-[10px]">
              {slices[hoveredIndex].percentage.toFixed(1)}٪
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      {showLegend && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
          {slices.map((slice, i) => (
            <div
              key={i}
              className={`flex items-center gap-1.5 text-xs cursor-pointer transition-opacity duration-200 ${hoveredIndex !== null && hoveredIndex !== i ? 'opacity-40' : 'opacity-100'
                }`}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: slice.color }}
              />
              <span className="text-cafe-light/70">{slice[labelKey]}</span>
              <span className="text-cafe-light/40">({slice.percentage.toFixed(0)}٪)</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
import { useState } from 'react';

/**
 * نمودار میله‌ای افقی (Horizontal Bar Chart) با SVG خالص
 * مناسب برای نمایش رتبه‌بندی محصولات پرفروش
 */
export default function HorizontalBarChart({ data, dataKey, labelKey, secondaryKey, color = '#f59e0b', formatValue, formatSecondary, maxItems = 10 }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-cafe-light/40">
        داده‌ای برای نمایش وجود ندارد
      </div>
    );
  }

  const displayData = data.slice(0, maxItems);
  const values = displayData.map((d) => parseFloat(d[dataKey]) || 0);
  const maxValue = Math.max(...values, 1);

  return (
    <div className="w-full space-y-2">
      {displayData.map((d, i) => {
        const value = parseFloat(d[dataKey]) || 0;
        const secondaryValue = secondaryKey ? d[secondaryKey] : null;
        const widthPercent = (value / maxValue) * 100;
        const isHovered = hoveredIndex === i;
        const rank = i + 1;

        return (
          <div
            key={i}
            className={`flex items-center gap-3 p-2 rounded-lg transition-all duration-200 cursor-pointer ${isHovered ? 'bg-white/10' : 'bg-transparent'
              }`}
            onMouseEnter={() => setHoveredIndex(i)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {/* Rank */}
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${rank <= 3
              ? rank === 1
                ? 'bg-yellow-500/20 text-yellow-400'
                : rank === 2
                  ? 'bg-gray-400/20 text-gray-300'
                  : 'bg-amber-600/20 text-amber-500'
              : 'bg-white/10 text-cafe-light/40'
              }`}>
              {rank.toLocaleString('fa-IR')}
            </div>

            {/* Label */}
            <div className="w-28 shrink-0">
              <div className="text-sm text-cafe-light font-medium truncate">
                {d[labelKey]}
              </div>
              {secondaryValue !== null && (
                <div className="text-[10px] text-cafe-light/40">
                  {formatSecondary ? formatSecondary(secondaryValue) : secondaryValue}
                </div>
              )}
            </div>

            {/* Bar */}
            <div className="flex-1 h-6 bg-white/5 rounded-full overflow-hidden relative">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden"
                style={{
                  width: `${widthPercent}%`,
                  background: isHovered
                    ? `linear-gradient(90deg, ${color}, ${color}dd)`
                    : `linear-gradient(90deg, ${color}99, ${color}66)`,
                }}
              >
                {/* Shine effect */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
              </div>
            </div>

            {/* Value */}
            <div className="w-20 text-left shrink-0">
              <div className={`text-sm font-bold transition-colors duration-200 ${isHovered ? 'text-cafe-accent' : 'text-cafe-light/70'
                }`}>
                {formatValue ? formatValue(value) : value.toLocaleString('fa-IR')}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
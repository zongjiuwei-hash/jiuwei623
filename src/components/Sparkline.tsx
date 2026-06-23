/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';

interface SparklineProps {
  data: number[];
  color: string;
  fillColor?: string;
  height?: number;
  dualData?: number[];
  dualColor?: string;
}

export default function Sparkline({
  data,
  color,
  fillColor,
  height = 40,
  dualData,
  dualColor = '#cf32ff',
}: SparklineProps) {
  const points1 = useMemo(() => {
    if (data.length === 0) return '';
    const maxVal = Math.max(...data, 1);
    const minVal = Math.min(...data, 0);
    const range = maxVal - minVal;
    
    const stepX = 100 / (data.length - 1);
    return data.map((val, i) => {
      const x = i * stepX;
      // standard inverted vertical space
      const y = height - ((val - minVal) / range) * (height - 4) - 2;
      return { x, y };
    });
  }, [data, height]);

  const linePath1 = useMemo(() => {
    return points1.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
  }, [points1]);

  const fillPath = useMemo(() => {
    if (points1.length === 0 || !fillColor) return '';
    return `${linePath1} L 100 ${height} L 0 ${height} Z`;
  }, [points1, linePath1, fillColor, height]);

  const points2 = useMemo(() => {
    if (!dualData || dualData.length === 0) return [];
    const maxVal = Math.max(...dualData, 1);
    const minVal = Math.min(...dualData, 0);
    const range = maxVal - minVal;
    
    const stepX = 100 / (dualData.length - 1);
    return dualData.map((val, i) => {
      const x = i * stepX;
      const y = height - ((val - minVal) / range) * (height - 4) - 2;
      return { x, y };
    });
  }, [dualData, height]);

  const linePath2 = useMemo(() => {
    return points2.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
  }, [points2]);

  return (
    <div className="w-full relative" style={{ height: `${height}px` }}>
      <svg
        viewBox={`0 0 100 ${height}`}
        className="w-full h-full overflow-visible"
        preserveAspectRatio="none"
      >
        {/* Fill path if specified (first dataset only) */}
        {fillColor && fillPath && (
          <path d={fillPath} fill={fillColor} className="transition-all duration-300" />
        )}

        {/* First Line */}
        {linePath1 && (
          <path
            d={linePath1}
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-all duration-300"
          />
        )}

        {/* Optional Second Line */}
        {dualData && linePath2 && (
          <path
            d={linePath2}
            fill="none"
            stroke={dualColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-all duration-300"
          />
        )}
      </svg>
    </div>
  );
}

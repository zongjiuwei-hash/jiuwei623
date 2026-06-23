/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { PlayerData, QuarterFilter } from '../types';

interface MonthlyTrendChartProps {
  dataset: PlayerData[];
  processedData: { avgVal: number; peakVal: number }[];
  currentQuarter: QuarterFilter;
  selectedMonthIndex: number;
  setSelectedMonthIndex: (index: number) => void;
}

export default function MonthlyTrendChart({
  dataset,
  processedData,
  currentQuarter,
  selectedMonthIndex,
  setSelectedMonthIndex,
}: MonthlyTrendChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 120 });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // ResizeObserver for extreme resilience
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 200),
          height: Math.max(height, 100),
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const dMax = 1500000; // safe peak maximum

  const padding = { top: 15, right: 10, bottom: 20, left: 45 };
  const graphWidth = dimensions.width - padding.left - padding.right;
  const graphHeight = dimensions.height - padding.top - padding.bottom;

  // Grid coordinates calculated reactively
  const points = useMemo(() => {
    return processedData.map((d, i) => {
      const stepX = graphWidth / 11;
      const x = padding.left + i * stepX;
      
      const yAvg = padding.top + graphHeight - (d.avgVal / dMax) * graphHeight;
      const yPeak = padding.top + graphHeight - (d.peakVal / dMax) * graphHeight;

      return { x, yAvg, yPeak, ...d, month: dataset[i].month, quarter: dataset[i].quarter };
    });
  }, [processedData, dataset, graphWidth, graphHeight]);

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points.reduce((path, p, i) => {
      const isDimmed = currentQuarter !== 'ALL' && p.quarter !== currentQuarter;
      if (isDimmed) return path; // Skip dimmed points for line continuity or split nicely
      return i === 0 || path === '' ? `M ${p.x} ${p.yPeak}` : `${path} L ${p.x} ${p.yPeak}`;
    }, '');
  }, [points, currentQuarter]);

  return (
    <div ref={containerRef} className="w-full h-full relative font-sans">
      <svg width={dimensions.width} height={dimensions.height} className="overflow-visible">
        <defs>
          {/* Blue Column Gradient */}
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#26e3ff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.15" />
          </linearGradient>

          {/* Glowing Filter */}
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* X and Y Grid lines */}
        <g stroke="rgba(255,255,255,0.02)" strokeWidth="1">
          <line x1={padding.left} y1={padding.top} x2={dimensions.width - padding.right} y2={padding.top} />
          <line x1={padding.left} y1={padding.top + graphHeight / 2} x2={dimensions.width - padding.right} y2={padding.top + graphHeight / 2} />
          <line x1={padding.left} y1={padding.top + graphHeight} x2={dimensions.width - padding.right} y2={padding.top + graphHeight} />
        </g>

        {/* Y Axis markings */}
        <g className="text-[9px] fill-slate-500 font-mono" textAnchor="end">
          <text x={padding.left - 8} y={padding.top + 3}>1.5M</text>
          <text x={padding.left - 8} y={padding.top + graphHeight / 2 + 3}>750K</text>
          <text x={padding.left - 8} y={padding.top + graphHeight + 3}>0</text>
        </g>

        {/* Bar & Line Rendering */}
        {points.map((p, i) => {
          const isDimmed = currentQuarter !== 'ALL' && p.quarter !== currentQuarter;
          const barWidth = Math.max(8, graphWidth / 12 * 0.45);
          const colX = p.x - barWidth / 2;
          const colHeight = padding.top + graphHeight - p.yAvg;
          const isSelected = selectedMonthIndex === i;

          return (
            <g key={i} className="transition-opacity duration-150" opacity={isDimmed ? 0.15 : 1}>
              {/* Interactive background column catch-all area */}
              <rect
                x={p.x - graphWidth / 22}
                y={padding.top}
                width={graphWidth / 11}
                height={graphHeight}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setSelectedMonthIndex(i)}
              />

              {/* Bar column (Avg Players) */}
              <rect
                x={colX}
                y={p.yAvg}
                width={barWidth}
                height={Math.max(2, colHeight)}
                fill="url(#barGrad)"
                rx="2"
                stroke={isSelected ? '#26e3ff' : 'transparent'}
                strokeWidth="1"
                className="pointer-events-none transition-all"
              />

              {/* X labels */}
              <text
                x={p.x}
                y={dimensions.height - 4}
                className={`text-[8.5px] font-mono text-center pointer-events-none ${
                  isSelected ? 'fill-cyan-400 font-bold' : 'fill-slate-500'
                }`}
                textAnchor="middle"
              >
                {p.month.replace('月', '')}
              </text>
            </g>
          );
        })}

        {/* Line connection (Peak Players) */}
        <path
          d={linePath}
          fill="none"
          stroke="#cf32ff"
          strokeWidth="2.2"
          filter="url(#glow)"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none"
        />

        {/* Small pointer nodes over the peak line */}
        {points.map((p, i) => {
          const isDimmed = currentQuarter !== 'ALL' && p.quarter !== currentQuarter;
          if (isDimmed) return null;
          const isSelected = selectedMonthIndex === i;

          return (
            <circle
              key={`peak-node-${i}`}
              cx={p.x}
              cy={p.yPeak}
              r={isSelected ? 4.5 : 2.5}
              fill={isSelected ? '#cf32ff' : '#060813'}
              stroke="#cf32ff"
              strokeWidth={isSelected ? 2.5 : 1.5}
              className="pointer-events-none transition-all"
            />
          );
        })}
      </svg>

      {/* Floating Hover Tooltip */}
      {hoveredIdx !== null && (
        <div
          className="absolute card-bg px-2.5 py-2 rounded-lg border border-slate-700 text-[10px] pointer-events-none shadow-xl z-30 flex flex-col gap-0.5"
          style={{
            left: `${Math.min(dimensions.width - 130, Math.max(10, points[hoveredIdx].x - 60))}px`,
            top: `${Math.max(5, points[hoveredIdx].yPeak - 50)}px`,
          }}
        >
          <span className="font-bold text-white mb-1 border-b border-white/5 pb-0.5">{dataset[hoveredIdx].month}度数值</span>
          <div className="flex justify-between gap-4">
            <span className="text-cyan-400">日均(Avg):</span>
            <span className="font-mono font-bold">{Math.round(processedData[hoveredIdx].avgVal).toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-purple-400">峰值(Peak):</span>
            <span className="font-mono font-bold">{Math.round(processedData[hoveredIdx].peakVal).toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}

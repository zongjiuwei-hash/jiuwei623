/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { PlayerData, QuarterFilter } from '../types';

interface RadarChartProps {
  dataset: PlayerData[];
  processedData: { avgVal: number; peakVal: number }[];
  selectedMonthIndex: number;
  setSelectedMonthIndex: (index: number) => void;
  hoveredMonthIndex: number | null;
  setHoveredMonthIndex: (index: number | null) => void;
  onUpdateValue: (index: number, type: 'avg' | 'peak', newValue: number) => void;
  currentQuarter: QuarterFilter;
}

const MAX_VAL = 1400000;

export default function RadarChart({
  dataset,
  processedData,
  selectedMonthIndex,
  setSelectedMonthIndex,
  hoveredMonthIndex,
  setHoveredMonthIndex,
  onUpdateValue,
  currentQuarter,
}: RadarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [dimensions, setDimensions] = useState({ width: 400, height: 400 });
  const [dragTarget, setDragTarget] = useState<{ index: number; type: 'avg' | 'peak' } | null>(null);
  const [localHoveredTarget, setLocalHoveredTarget] = useState<{ index: number; type: 'avg' | 'peak' } | null>(null);

  // Responsive Container sizing via ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 280),
          height: Math.max(height, 280),
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const { cx, cy, R } = useMemo(() => {
    const cx = dimensions.width / 2;
    const cy = dimensions.height / 2;
    const R = Math.min(dimensions.width, dimensions.height) * 0.40;
    return { cx, cy, R };
  }, [dimensions]);

  const getAxisAngle = (index: number) => {
    return -Math.PI / 2 + index * ((Math.PI * 2) / 12);
  };

  const valToCoords = (index: number, val: number) => {
    const angle = getAxisAngle(index);
    const radius = (val / MAX_VAL) * R;
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  };

  const coordsToVal = (index: number, mx: number, my: number) => {
    const angle = getAxisAngle(index);
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const vx = mx - cx;
    const vy = my - cy;
    let projectedLen = vx * ux + vy * uy;
    if (projectedLen < 0) projectedLen = 0;
    if (projectedLen > R) projectedLen = R;
    return Math.round((projectedLen / R) * MAX_VAL);
  };

  // Redraw Canvas on scale or state update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = dimensions.width * dpr;
    canvas.height = dimensions.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, dimensions.width, dimensions.height);

    // Dodecagon Outer Circles / Concentric Rings
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;

    for (let step = 1; step <= 5; step++) {
      const stepRadius = (step / 5) * R;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const angle = getAxisAngle(i);
        const x = cx + stepRadius * Math.cos(angle);
        const y = cy + stepRadius * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 12 Outer Axes + Labels
    for (let i = 0; i < 12; i++) {
      const angle = getAxisAngle(i);
      const isHoveredAxis = hoveredMonthIndex === i;
      ctx.strokeStyle = isHoveredAxis ? 'rgba(38, 227, 255, 0.25)' : 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = isHoveredAxis ? 2 : 1;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + R * Math.cos(angle), cy + R * Math.sin(angle));
      ctx.stroke();

      // Quarter-based dimming
      const isDimmed = currentQuarter !== 'ALL' && dataset[i].quarter !== currentQuarter;
      ctx.fillStyle = isDimmed 
        ? 'rgba(100, 116, 139, 0.15)' 
        : (isHoveredAxis ? '#26e3ff' : 'rgba(203, 213, 225, 0.7)');
      ctx.font = isHoveredAxis ? 'bold 10px monospace' : '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const labelDist = R + 14;
      const lx = cx + labelDist * Math.cos(angle);
      const ly = cy + labelDist * Math.sin(angle);

      // Render standard month names
      ctx.fillText(dataset[i].month, lx, ly);
    }

    // Draw Average Players Polygon (Blue/Cyan)
    ctx.fillStyle = 'rgba(38, 227, 255, 0.14)';
    ctx.strokeStyle = 'rgba(38, 227, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    processedData.forEach((d, i) => {
      const coords = valToCoords(i, d.avgVal);
      if (i === 0) ctx.moveTo(coords.x, coords.y);
      else ctx.lineTo(coords.x, coords.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Draw Peak Players Polygon (Purple)
    ctx.fillStyle = 'rgba(207, 50, 255, 0.10)';
    ctx.strokeStyle = 'rgba(207, 50, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    processedData.forEach((d, i) => {
      const coords = valToCoords(i, d.peakVal);
      if (i === 0) ctx.moveTo(coords.x, coords.y);
      else ctx.lineTo(coords.x, coords.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Draw interactive handle nodes
    processedData.forEach((d, i) => {
      const avgCoords = valToCoords(i, d.avgVal);
      const peakCoords = valToCoords(i, d.peakVal);

      // Handle hover highlight for AVG handles
      const isHoveredAvg = localHoveredTarget && localHoveredTarget.index === i && localHoveredTarget.type === 'avg';
      ctx.fillStyle = isHoveredAvg ? '#26e3ff' : '#030409';
      ctx.strokeStyle = '#26e3ff';
      ctx.lineWidth = isHoveredAvg ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(avgCoords.x, avgCoords.y, isHoveredAvg ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Handle hover highlight for PEAK handles
      const isHoveredPeak = localHoveredTarget && localHoveredTarget.index === i && localHoveredTarget.type === 'peak';
      ctx.fillStyle = isHoveredPeak ? '#cf32ff' : '#030409';
      ctx.strokeStyle = '#cf32ff';
      ctx.lineWidth = isHoveredPeak ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(peakCoords.x, peakCoords.y, isHoveredPeak ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

  }, [dimensions, cx, cy, R, processedData, dataset, currentQuarter, hoveredMonthIndex, localHoveredTarget]);

  // Coordinates resolution
  const getMouseCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { mx: 0, my: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      mx: e.clientX - rect.left,
      my: e.clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { mx, my } = getMouseCoords(e);
    let closestDist = 12;
    let target: { index: number; type: 'avg' | 'peak' } | null = null;

    for (let i = 0; i < 12; i++) {
      const avgCoords = valToCoords(i, processedData[i].avgVal);
      const peakCoords = valToCoords(i, processedData[i].peakVal);

      const dAvg = Math.hypot(mx - avgCoords.x, my - avgCoords.y);
      if (dAvg < closestDist) {
        closestDist = dAvg;
        target = { index: i, type: 'avg' };
      }

      const dPeak = Math.hypot(mx - peakCoords.x, my - peakCoords.y);
      if (dPeak < closestDist) {
        closestDist = dPeak;
        target = { index: i, type: 'peak' };
      }
    }

    if (target) {
      setDragTarget(target);
      setSelectedMonthIndex(target.index);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { mx, my } = getMouseCoords(e);

    if (dragTarget) {
      const newVal = coordsToVal(dragTarget.index, mx, my);
      onUpdateValue(dragTarget.index, dragTarget.type, newVal);
      return;
    }

    // Solve for axes hovering
    let closestAxisIndex = null;
    let minAngleDiff = 0.25; // tolerance
    let relativeAngle = Math.atan2(my - cy, mx - cx);
    
    // Normalize to [-Math.PI/2, Math.PI*1.5]
    if (relativeAngle < -Math.PI / 2) {
      relativeAngle += Math.PI * 2;
    }

    for (let i = 0; i < 12; i++) {
      const axisAngle = getAxisAngle(i);
      const diff = Math.abs(relativeAngle - axisAngle);
      const cyclicDiff = Math.min(diff, Math.PI * 2 - diff);
      if (cyclicDiff < minAngleDiff) {
        closestAxisIndex = i;
        break;
      }
    }
    setHoveredMonthIndex(closestAxisIndex);

    // Solve for handle hovering
    let closestDist = 10;
    let hTarget: { index: number; type: 'avg' | 'peak' } | null = null;
    for (let i = 0; i < 12; i++) {
      const avgCoords = valToCoords(i, processedData[i].avgVal);
      const peakCoords = valToCoords(i, processedData[i].peakVal);

      const dAvg = Math.hypot(mx - avgCoords.x, my - avgCoords.y);
      if (dAvg < closestDist) {
        closestDist = dAvg;
        hTarget = { index: i, type: 'avg' };
      }

      const dPeak = Math.hypot(mx - peakCoords.x, my - peakCoords.y);
      if (dPeak < closestDist) {
        closestDist = dPeak;
        hTarget = { index: i, type: 'peak' };
      }
    }
    setLocalHoveredTarget(hTarget);
  };

  const handleMouseUp = () => {
    setDragTarget(null);
  };

  // Calc Dynamic Indicator Locations
  const peak3Coords = valToCoords(2, processedData[2].peakVal);
  const julCoords = valToCoords(6, processedData[6].peakVal);
  const octCoords = valToCoords(9, processedData[9].avgVal);

  return (
    <div ref={containerRef} className="w-full h-full relative" id="radar-container">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="w-full h-full cursor-crosshair"
      />

      {/* Center Circle Activity index status metric */}
      <div 
        className="absolute flex flex-col items-center justify-center bg-[#070915]/95 w-20 h-20 rounded-full border-2 border-dashed border-purple-500/20 shadow-2xl z-20 pointer-events-none text-center"
        style={{
          left: `${cx}px`,
          top: `${cy}px`,
          transform: 'translate(-50%, -50%)'
        }}
      >
        <span className="text-lg font-black text-purple-400 glow-purple font-display">
          {Math.round((processedData.reduce((acc, d) => acc + d.avgVal, 0) / (345000 * 12)) * 95)}%
        </span>
        <span className="text-[7px] text-slate-500 uppercase tracking-widest leading-none mt-1 scale-90">Activity</span>
        <span className="text-[6px] text-slate-600 uppercase tracking-widest scale-75">Index</span>
      </div>

      {/* Floating high-fidelity interactive annotation cards */}
      <div
        className="absolute card-bg px-2.5 py-1 rounded border border-purple-500/30 text-[9px] z-20 pointer-events-none whitespace-nowrap transition-all duration-75"
        style={{
          left: `${peak3Coords.x + 12}px`,
          top: `${peak3Coords.y - 12}px`,
        }}
      >
        <span className="text-purple-400 font-bold uppercase tracking-wide">3月周年大爆发</span>
      </div>

      <div
        className="absolute card-bg p-2 rounded border border-cyan-500/30 text-[9px] z-20 pointer-events-none whitespace-nowrap transition-all duration-75"
        style={{
          left: `${julCoords.x + 12}px`,
          top: `${julCoords.y + 12}px`,
        }}
      >
         <span className="text-cyan-400 font-bold">7月暑期高峰: deston</span>
         <p className="text-[8px] text-slate-400 mt-0.5">Peak {Math.round(processedData[6].peakVal).toLocaleString()}</p>
      </div>

      <div
        className="absolute card-bg p-2 rounded border border-amber-500/30 text-[9px] z-20 pointer-events-none whitespace-nowrap transition-all duration-75"
        style={{
          left: `${octCoords.x - 80}px`,
          top: `${octCoords.y - 50}px`,
        }}
      >
         <span className="text-amber-400 font-bold">10月最低谷</span>
         <p className="text-[8px] text-slate-400 mt-0.5">Avg {Math.round(processedData[9].avgVal).toLocaleString()}</p>
      </div>
    </div>
  );
}

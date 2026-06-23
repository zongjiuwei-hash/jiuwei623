/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface PeakGaugeProps {
  avgVal: number;
  peakVal: number;
}

export default function PeakGauge({ avgVal, peakVal }: PeakGaugeProps) {
  // Peak metric normalization (MAX: 1.4M)
  const peakMax = 1400000;
  const peakPct = Math.min(1, Math.max(0, peakVal / peakMax));

  // Avg metric normalization (MAX: 400K)
  const avgMax = 400000;
  const avgPct = Math.min(1, Math.max(0, avgVal / avgMax));

  const size = 80;
  const center = size / 2;

  const rPeak = 32;
  const circPeak = 2 * Math.PI * rPeak;
  const strokeDashoffsetPeak = circPeak * (1 - peakPct);

  const rAvg = 24;
  const circAvg = 2 * Math.PI * rAvg;
  const strokeDashoffsetAvg = circAvg * (1 - avgPct);

  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background track rings */}
        <circle
          cx={center}
          cy={center}
          r={rPeak}
          fill="transparent"
          stroke="rgba(255, 255, 255, 0.02)"
          strokeWidth="3.5"
        />
        <circle
          cx={center}
          cy={center}
          r={rAvg}
          fill="transparent"
          stroke="rgba(255, 255, 255, 0.02)"
          strokeWidth="3.5"
        />

        {/* Outer Peak ring (Violet/Purple) */}
        <circle
          cx={center}
          cy={center}
          r={rPeak}
          fill="transparent"
          stroke="#cf32ff"
          strokeWidth="3.5"
          strokeDasharray={circPeak}
          strokeDashoffset={strokeDashoffsetPeak}
          strokeLinecap="round"
          className="transition-all duration-300"
          style={{ filter: 'drop-shadow(0px 0px 4px rgba(207, 50, 255, 0.5))' }}
        />

        {/* Inner Avg ring (Cyan) */}
        <circle
          cx={center}
          cy={center}
          r={rAvg}
          fill="transparent"
          stroke="#26e3ff"
          strokeWidth="3.5"
          strokeDasharray={circAvg}
          strokeDashoffset={strokeDashoffsetAvg}
          strokeLinecap="round"
          className="transition-all duration-300"
          style={{ filter: 'drop-shadow(0px 0px 4px rgba(38, 227, 255, 0.5))' }}
        />
      </svg>
    </div>
  );
}

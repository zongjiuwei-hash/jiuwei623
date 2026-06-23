/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface SettingsDrawerProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  simulating: boolean;
  setSimulating: (val: boolean) => void;
  varianceRatio: number;
  setVarianceRatio: (val: number) => void;
  onReset: () => void;
}

export default function SettingsDrawer({
  isOpen,
  setIsOpen,
  simulating,
  setSimulating,
  varianceRatio,
  setVarianceRatio,
  onReset,
}: SettingsDrawerProps) {
  return (
    <div
      onClick={() => setIsOpen(false)}
      className={`fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300 z-50 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute right-0 top-0 h-full w-[340px] bg-[#0c0d1e]/95 border-l border-white/10 shadow-2xl transition-transform duration-300 transform flex flex-col text-xs font-sans ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#090b16]">
          <span className="font-bold text-white flex items-center gap-2">
            <i className="fa-solid fa-gears text-blue-400 mr-1.5"></i>
            ORION 大屏配置中控
          </span>
          <button
            onClick={() => setIsOpen(false)}
            className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-all cursor-pointer"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Configurations */}
        <div className="p-4 space-y-6 flex-1 overflow-y-auto">
          {/* Drift Toggle */}
          <div className="space-y-2">
            <p className="font-semibold text-slate-200">自驱动漂移</p>
            <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded border border-white/5">
              <span>允许圆点自由物理漂移</span>
              <button
                onClick={() => setSimulating(!simulating)}
                className={`w-10 h-5 rounded-full transition-colors relative focus:outline-none cursor-pointer ${
                  simulating ? 'bg-blue-600' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-transform ${
                    simulating ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Variance Amplitude Range */}
          <div className="space-y-2">
            <div className="flex justify-between text-slate-200">
              <span>物理运动波幅</span>
              <span className="text-blue-400 font-bold font-mono">{(varianceRatio * 100).toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="0.05"
              step="0.005"
              value={varianceRatio}
              onChange={(e) => setVarianceRatio(parseFloat(e.target.value))}
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>

          <button
            onClick={() => {
              onReset();
              setIsOpen(false);
            }}
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded transition-all cursor-pointer shadow-lg shadow-blue-500/20"
          >
            <i className="fa-solid fa-rotate-left mr-1.5"></i> 一键复原图内初始数据
          </button>
        </div>

        {/* Footer info */}
        <div className="p-4 bg-slate-950/40 border-t border-white/5 text-[9px] text-slate-600 text-center">
          ORION TELEMETRY SERVICE V4.12
        </div>
      </div>
    </div>
  );
}

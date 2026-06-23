/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { PlayerData, ActiveView, FocusMetric, QuarterFilter } from './types';
import { DEFAULT_PLAYER_DATA, PUBG_OFFICIAL_IMAGES } from './data';

import RadarChart from './components/RadarChart';
import MonthlyTrendChart from './components/MonthlyTrendChart';
import SettingsDrawer from './components/SettingsDrawer';
import PeakGauge from './components/PeakGauge';
import Sparkline from './components/Sparkline';

export default function App() {
  // --- States ---
  const [dataset, setDataset] = useState<PlayerData[]>(() => JSON.parse(JSON.stringify(DEFAULT_PLAYER_DATA)));
  const [currentView, setCurrentView] = useState<ActiveView>('Overview');
  const [focusMetric, setFocusMetric] = useState<FocusMetric>('peak');
  const [currentQuarter, setCurrentQuarter] = useState<QuarterFilter>('ALL');
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(2); // Default March (3月)
  const [hoveredMonthIndex, setHoveredMonthIndex] = useState<number | null>(null);
  
  // Custom Controls
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [simulating, setSimulating] = useState(true);
  const [varianceRatio, setVarianceRatio] = useState(0.015);
  
  // Searching & Event tracker
  const [searchVal, setSearchVal] = useState('');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // 60FPS telemetry tick loop
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let animId: number;
    const run = () => {
      setTick((t) => t + 1);
      animId = requestAnimationFrame(run);
    };
    animId = requestAnimationFrame(run);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Waving live dataset representing live physics telemetry
  const processedData = useMemo(() => {
    const now = Date.now();
    return dataset.map((item, idx) => {
      const avgWave = !simulating ? 0 : Math.sin(now / 1500 + idx * 1.5) * 14000 * (varianceRatio / 0.015);
      const peakWave = !simulating ? 0 : Math.cos(now / 1800 + idx * 2.1) * 20000 * (varianceRatio / 0.015);
      return {
        avgVal: Math.max(0, item.avgNum + avgWave),
        peakVal: Math.max(0, item.peakNum + peakWave),
      };
    });
  }, [dataset, simulating, varianceRatio, tick]);

  // Comprehensive aggregate metrics computed incrementally
  const metrics = useMemo(() => {
    const allPeaks = processedData.map(d => d.peakVal);
    const allAvgs = processedData.map(d => d.avgVal);

    const maxPeakNum = Math.max(...allPeaks, 1);
    const peakIdx = allPeaks.indexOf(maxPeakNum);
    const peakMonthName = dataset[peakIdx]?.month || '3月';

    const avgYearValue = Math.round(allAvgs.reduce((a, b) => a + b, 0) / 12);
    const avgPeakValue = Math.round(allPeaks.reduce((a, b) => a + b, 0) / 12);

    // Dynamic standard deviation (SD)
    const variance = allPeaks.reduce((acc, val) => acc + Math.pow(val - avgPeakValue, 2), 0) / 12;
    const stdDev = Math.sqrt(variance);
    const volatilityPct = ((stdDev / avgPeakValue) * 100).toFixed(1);

    const lowestAvgNum = Math.min(...allAvgs);
    const lowestIdx = allAvgs.indexOf(lowestAvgNum);
    const lowestMonthName = dataset[lowestIdx]?.month || '10月';

    return {
      maxPeakNum,
      peakMonthName,
      avgYearValue,
      avgPeakValue,
      stdDev,
      volatilityPct,
      lowestMonthName,
      lowestAvgNum,
    };
  }, [processedData, dataset]);

  // Key Event triggers with original Chinese subtitles
  const keyEvents = [
    { idx: 2, badge: '3月 · 1329k', info: '年度最高峰 : 8周年庆典...', color: 'bg-cyan-400' },
    { idx: 6, badge: '7月 · 944k', info: '暑期高峰 : 联动大型IP', color: 'bg-purple-500' },
    { idx: 7, badge: '8月 · 724k', info: '联动顶级超跑 布加迪', color: 'bg-pink-500' },
    { idx: 10, badge: '11月 · 691k', info: '联动顶级超跑 帕加尼', color: 'bg-green-500' },
    { idx: 11, badge: '12月 · 751k', info: '年终“PUBG大聚会”...', color: 'bg-blue-500' },
  ];

  // Search Submit Handler
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchVal.trim();
    if (!query) return;

    const matchedIdx = dataset.findIndex(
      (item) => item.month === query || item.month.replace('月', '') === query
    );

    if (matchedIdx !== -1) {
      setSelectedMonthIndex(matchedIdx);
      setSearchVal('');
    } else {
      alert('未匹配到月份。请输入完整的如 “3月” 或 “3”');
    }
  };

  const triggerAlert = (msg: string) => {
    alert(msg);
  };

  const updateDatasetValue = (idx: number, type: 'avg' | 'peak', val: number) => {
    setDataset((prev) => {
      const copy = [...prev];
      if (type === 'avg') {
        copy[idx] = { ...copy[idx], avgNum: Math.round(val) };
      } else {
        copy[idx] = { ...copy[idx], peakNum: Math.round(val) };
      }
      return copy;
    });
  };

  const resetToDefault = () => {
    setDataset(JSON.parse(JSON.stringify(DEFAULT_PLAYER_DATA)));
    setSelectedMonthIndex(2);
  };

  // 12 Months official update images with custom titles
  const currentPromo = PUBG_OFFICIAL_IMAGES[selectedMonthIndex] || PUBG_OFFICIAL_IMAGES[0];

  return (
    <div className="relative min-h-screen text-slate-300 font-sans select-none pb-6 overflow-x-hidden bg-[#060813]">
      {/* Background visual curve */}
      <div 
        className="absolute left-0 top-0 w-[45%] h-full pointer-events-none z-0"
        style={{
          background: 'radial-gradient(circle at -20% 50%, rgba(13, 18, 41, 0.95) 0%, rgba(6, 8, 19, 0) 100%)'
        }}
      />

      {/* ================== 1. 顶部 ORION 导航栏 (全键联通) ================== */}
      <nav className="relative z-30 bg-[#090b16] h-14 border-b border-white/5 flex items-center justify-between px-6">
        {/* Left Side Logo & Search */}
        <div className="flex items-center gap-2">
          <div 
            onClick={resetToDefault}
            className="w-6 h-6 rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 cursor-pointer"
          >
            <div className="w-3.5 h-3.5 rounded-full bg-[#090b16]" />
          </div>
          <span 
            onClick={resetToDefault}
            className="text-white font-extrabold text-sm tracking-widest cursor-pointer font-display"
          >
            ORION
          </span>

          {/* Search bar form */}
          <form onSubmit={handleSearchSubmit} className="relative ml-8 hidden md:block">
            <input 
              type="text" 
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="输入月份搜索(如 '3月')..." 
              className="w-64 h-8 bg-[#111326]/60 border border-white/10 rounded px-3 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/40"
            />
            <button type="submit" className="absolute right-3 top-2 text-slate-500 hover:text-slate-300 text-xs">
              <i className="fa-solid fa-magnifying-glass"></i>
            </button>
          </form>
        </div>

        {/* Middle Flat Active Nav Indicators */}
        <div className="relative flex items-center gap-8 text-xs font-medium text-slate-400 h-full">
          {([ 'Statistics', 'Overview', 'Dashboard', 'Analytics' ] as ActiveView[]).map((view) => {
            const isActive = currentView === view;
            return (
              <button
                key={view}
                onClick={() => setCurrentView(view)}
                className={`py-4 transition-all hover:text-white cursor-pointer ${
                  isActive ? 'text-white font-semibold relative after:content-[\'\'] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-blue-500 after:shadow-lg after:shadow-blue-500/50' : 'text-slate-400'
                }`}
              >
                {view}
              </button>
            );
          })}
        </div>

        {/* Right Interaction icons */}
        <div className="flex items-center gap-4 text-slate-400 text-sm">
          <button 
            onClick={() => triggerAlert('ORION 系统通知：开发联通测试通道正常！')}
            className="hover:text-white transition-all cursor-pointer"
          >
            <i className="fa-regular fa-user"></i>
          </button>
          <button 
            onClick={() => setIsDrawerOpen(true)}
            className="hover:text-white transition-all cursor-pointer"
          >
            <i className="fa-solid fa-sliders"></i>
          </button>
        </div>
      </nav>

      {/* ================== 2. 大屏主布局网格 ================== */}
      <main className="relative z-10 max-w-[1920px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 px-6 mt-6">
        
        {/* ===== 左侧信息列 ===== */}
        <div className="lg:col-span-3 flex flex-col gap-6 justify-between">
          
          {/* 标题及年度核心峰值 */}
          <div className="p-2">
            <h1 className="text-3xl font-black text-white tracking-wider font-display">PUBG 2025</h1>
            <h2 className="text-lg font-bold text-slate-100 tracking-wide mt-1">年度信息可视化</h2>
            <p className="text-xs text-slate-500 mt-1">Avg Players / Peak Players</p>

            <div className="mt-8">
              <p className="text-xs text-slate-400 tracking-wider">
                {focusMetric === 'peak' ? '年度峰值并发在线' : '年度平均日均在线'}
              </p>
              <p className="text-4xl font-extrabold text-white mt-2 tracking-wide glow-purple font-display">
                {focusMetric === 'peak' 
                  ? Math.round(metrics.maxPeakNum).toLocaleString() 
                  : Math.round(metrics.avgYearValue).toLocaleString()}
              </p>
              <p className="text-[11px] text-[#bd47ff] mt-2 flex items-center gap-1.5 font-medium transition-all duration-300">
                {focusMetric === 'peak' ? (
                  <>3月 · 8周年庆典大版本爆发</>
                ) : (
                  <>12 个月日均大盘整体稳定性良好</>
                )}
              </p>
            </div>

            {/* 维度过滤按钮 */}
            <div className="flex gap-4 mt-8">
              <button 
                onClick={() => setFocusMetric('peak')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-full cursor-pointer transition-all border ${
                  focusMetric === 'peak' 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 border-blue-400/30' 
                    : 'border-slate-700 text-slate-400 hover:text-white bg-transparent'
                }`}
              >
                Peak
              </button>
              <button 
                onClick={() => setFocusMetric('avg')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-full cursor-pointer transition-all border ${
                  focusMetric === 'avg' 
                    ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20 border-cyan-400/30' 
                    : 'border-slate-700 text-slate-400 hover:text-white bg-transparent'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          {/* 历史月份列表 Quantity of data */}
          <div className="card-bg p-5 rounded-2xl flex-1 flex flex-col justify-between min-h-[280px]">
            <div className="flex justify-between items-baseline mb-3">
              <h3 className="text-xs font-bold text-slate-300 tracking-wider">Quantity of data</h3>
              <div className="flex text-[10px] text-slate-500 gap-8">
                <span className={`transition-all duration-300 ${focusMetric === 'avg' ? 'font-bold text-slate-200' : ''}`}>AVG</span>
                <span className={`transition-all duration-300 ${focusMetric === 'peak' ? 'font-bold text-slate-200' : ''}`}>PEAK</span>
              </div>
            </div>

            <div className="overflow-y-auto flex-1 pr-1 max-h-[220px]">
              <table className="w-full text-xs text-left">
                <tbody className="divide-y divide-white/5 text-slate-400">
                  {dataset.map((item, idx) => {
                    const rowLive = processedData[idx] || { avgVal: item.avgNum, peakVal: item.peakNum };
                    const isSelected = selectedMonthIndex === idx;
                    const isDimmed = currentQuarter !== 'ALL' && item.quarter !== currentQuarter;

                    return (
                      <tr 
                        key={item.month}
                        onMouseEnter={() => setHoveredMonthIndex(idx)}
                        onMouseLeave={() => setHoveredMonthIndex(null)}
                        onClick={() => setSelectedMonthIndex(idx)}
                        className={`border-b border-white/5 cursor-pointer transition-all duration-150 
                          ${isDimmed ? 'opacity-20' : 'opacity-100'} 
                          ${isSelected ? 'bg-white/5 border-l-2 border-l-cyan-400 pl-2' : 'hover:bg-white/5'}`}
                      >
                        <td className={`py-2.5 font-bold ${isSelected ? 'text-cyan-400' : 'text-slate-300'}`}>
                          {item.month}
                        </td>
                        <td className={`py-2.5 text-right font-mono ${
                          focusMetric === 'avg' ? 'text-cyan-400 font-bold' : 'text-cyan-400/40 font-normal'
                        }`}>
                          {Math.round(rowLive.avgVal / 1000)}k
                        </td>
                        <td className={`py-2.5 text-right font-mono ${
                          focusMetric === 'peak' ? 'text-purple-400 font-bold' : 'text-purple-400/40 font-normal'
                        }`}>
                          {Math.round(rowLive.peakVal / 1000)}k
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 底部左侧趋势小卡片 Monthly active trend */}
          <div className="card-bg p-5 rounded-2xl">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] text-slate-400">Monthly active trend</p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-xs text-slate-500 font-medium">年均日在线</span>
                  <span className="text-base font-bold text-white font-mono">
                    {Math.round(metrics.avgYearValue).toLocaleString()}
                  </span>
                </div>
              </div>
              <span className="text-xs text-[#ff3c70] font-semibold px-2 py-0.5 rounded bg-[#ff3c70]/10 border border-[#ff3c70]/20">
                -9.2%
              </span>
            </div>
            
            <div className="h-10 mt-2 w-full">
              <Sparkline 
                data={processedData.map(d => d.avgVal)} 
                color="#ff2a75" 
                fillColor="rgba(255, 42, 117, 0.08)"
                height={35}
              />
            </div>
            <p className="text-[9px] text-slate-600 text-left mt-1.5">PUBG 2025 DATA VISUALISATION</p>
          </div>
        </div>

        {/* ===== 中间主雷达图列 (绑定多视图按键交互) ===== */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          
          {/* 季度过滤选择器 */}
          <div className="flex justify-between items-center px-2">
            <span className="text-[10px] text-slate-500 tracking-wider">TIMELINE</span>
            <div className="flex gap-1 text-[11px]">
              {(['Q1', 'Q2', 'Q3', 'Q4', 'ALL'] as QuarterFilter[]).map((q) => {
                const isActive = currentQuarter === q;
                return (
                  <button 
                    key={q}
                    onClick={() => setCurrentQuarter(q)}
                    className={`px-3 py-1 rounded transition-all cursor-pointer ${
                      isActive 
                        ? 'bg-blue-600 text-white font-bold' 
                        : 'text-slate-400 hover:text-white bg-slate-900/50'
                    }`}
                  >
                    {q}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 动态多视图切换容器卡片 */}
          <div className="card-bg p-5 rounded-3xl relative flex flex-col items-center flex-1 min-h-[400px]">
            
            {/* 视图 1：Overview 主雷达图面板 (默认显示) */}
            <div className={`w-full h-full flex flex-col items-center flex-1 ${currentView !== 'Overview' ? 'hidden' : 'block'}`}>
              <div className="w-full text-center z-10">
                <h2 className="text-lg font-extrabold text-white tracking-wide font-display">Monthly Player Radar</h2>
                <p className="text-[10px] text-slate-500 mt-0.5">日均在线人数 × 峰值并发在线 (12个月全部显示)</p>
              </div>

              <div className="w-full flex-1 relative mt-1 flex justify-center items-center">
                <RadarChart 
                  dataset={dataset}
                  processedData={processedData}
                  selectedMonthIndex={selectedMonthIndex}
                  setSelectedMonthIndex={setSelectedMonthIndex}
                  hoveredMonthIndex={hoveredMonthIndex}
                  setHoveredMonthIndex={setHoveredMonthIndex}
                  onUpdateValue={updateDatasetValue}
                  currentQuarter={currentQuarter}
                />
              </div>

              {/* Legend overlay inside radar container (absolute positioning) */}
              <div className="absolute top-28 right-8 card-bg p-2.5 rounded border border-white/5 text-[9px] space-y-1 z-20 pointer-events-none">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span> 
                  Avg Players
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span> 
                  Peak Players
                </div>
              </div>
            </div>

            {/* 视图 2：Statistics 深度统计视图 (隐显控制) */}
            <div className={`w-full h-full flex flex-col justify-between flex-1 ${currentView !== 'Statistics' ? 'hidden' : 'block'}`}>
              <div className="text-center">
                <h2 className="text-md font-bold text-white font-display">大盘深度统计数据报告</h2>
                <p className="text-[10px] text-slate-500">Statistics Analysis View</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 my-auto text-xs">
                <div className="card-bg p-4 rounded-xl border border-white/5 space-y-2">
                  <p className="text-slate-400">均值标准差 (SD):</p>
                  <p className="text-lg font-bold text-cyan-400 font-mono">
                    {Math.round(metrics.stdDev).toLocaleString()}
                  </p>
                  <p className="text-[9px] text-slate-500">反应全年在日常周期内的变化离散度</p>
                </div>
                <div className="card-bg p-4 rounded-xl border border-white/5 space-y-2">
                  <p className="text-slate-400">大盘峰值上限 (Threshold):</p>
                  <p className="text-lg font-bold text-purple-400 font-mono">
                    {Math.round(metrics.maxPeakNum).toLocaleString()}
                  </p>
                  <p className="text-[9px] text-slate-500">历史绝对值安全上限线</p>
                </div>
              </div>
              <p className="text-[10px] text-center text-slate-600">※ 该报告自动由雷达物理圆点变化后毫秒级重新计算生成。</p>
            </div>

            {/* 视图 3：Dashboard 视图 (隐显控制) */}
            <div className={`w-full h-full flex flex-col justify-between flex-1 ${currentView !== 'Dashboard' ? 'hidden' : 'block'}`}>
              <div className="text-center">
                <h2 className="text-md font-bold text-white font-display">动态矩阵实时监控</h2>
                <p className="text-[10px] text-slate-500">Real-time Grid Monitoring</p>
              </div>
              
              <div className="grid grid-cols-3 gap-2 my-auto text-[10px] text-center">
                <div className="bg-slate-900/50 p-3 rounded">
                  <p className="text-slate-500">极值月份</p>
                  <p className="text-white font-bold text-sm mt-1">{metrics.peakMonthName}</p>
                </div>
                <div className="bg-slate-900/50 p-3 rounded">
                  <p className="text-slate-500">极低月份</p>
                  <p className="text-white font-bold text-sm mt-1">{metrics.lowestMonthName}</p>
                </div>
                <div className="bg-slate-900/50 p-3 rounded">
                  <p className="text-slate-500">季度平均波动</p>
                  <p className="text-purple-400 font-bold text-sm mt-1">{metrics.volatilityPct}%</p>
                </div>
              </div>
              <p className="text-[10px] text-center text-slate-600">实时控制流状态正常</p>
            </div>

            {/* 视图 4：Analytics 预测视图 */}
            <div className={`w-full h-full flex flex-col justify-between flex-1 ${currentView !== 'Analytics' ? 'hidden' : 'block'}`}>
              <div className="text-center">
                <h2 className="text-md font-bold text-white font-display">离散波动率与活跃预测</h2>
                <p className="text-[10px] text-slate-500">大盘数据预测模型</p>
              </div>

              <div className="my-auto space-y-3 text-xs">
                <div className="flex justify-between bg-slate-900 p-2 rounded">
                  <span className="text-slate-400">下季度峰值预测均值：</span>
                  <span className="text-purple-400 font-bold">
                    {Math.round(metrics.avgPeakValue).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between bg-slate-900 p-2 rounded">
                  <span class="text-slate-400">玩家活跃稳定度评价：</span>
                  <span className="text-emerald-400 font-bold">EXCELLENT (A)</span>
                </div>
              </div>
              <p className="text-[10px] text-center text-slate-600">模型运算周期：2000ms</p>
            </div>

          </div>

          {/* Monthly Trend 底部对比图 */}
          <div className="card-bg p-5 rounded-2xl relative overflow-hidden">
            {/* Watermarks */}
            <div className="absolute left-24 top-10 text-slate-100/5 text-4xl font-black pointer-events-none select-none font-mono">$10,340</div>
            <div className="absolute right-24 top-10 text-slate-100/5 text-4xl font-black pointer-events-none select-none font-mono">$4,406</div>

            <div className="flex justify-between items-center mb-3">
              <div>
                <h3 className="text-xs font-bold text-white tracking-widest">Monthly Trend</h3>
                <p className="text-[9px] text-slate-500 mt-0.5">柱形：日均在线人数；折线：峰值并发在线。</p>
              </div>

              <div className="flex gap-3 text-[9px] bg-slate-900/40 px-3 py-1 rounded border border-white/5 font-mono">
                <div className="flex flex-col items-end">
                  <span className="text-slate-500">Avg / Year</span>
                  <span className="text-white font-bold">{Math.round(metrics.avgYearValue).toLocaleString()}</span>
                </div>
                <div className="flex flex-col items-end border-l border-slate-800 pl-3">
                  <span className="text-slate-500">Peak Avg</span>
                  <span className="text-white font-bold">{Math.round(metrics.avgPeakValue).toLocaleString()}</span>
                </div>
                <div className="flex flex-col items-end border-l border-slate-800 pl-3">
                  <span className="text-purple-400">Volatility</span>
                  <span className="text-purple-400 font-bold">{metrics.volatilityPct}%</span>
                </div>
              </div>
            </div>

            <div className="w-full h-[120px]">
              <MonthlyTrendChart 
                dataset={dataset}
                processedData={processedData}
                currentQuarter={currentQuarter}
                selectedMonthIndex={selectedMonthIndex}
                setSelectedMonthIndex={setSelectedMonthIndex}
              />
            </div>
          </div>
        </div>

        {/* ===== 右侧核心大事件与极值列 ===== */}
        <div className="lg:col-span-3 flex flex-col gap-6 justify-between">
          
          {/* 全年走势 Quantity of data */}
          <div className="card-bg p-5 rounded-2xl">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xs font-bold text-slate-400">Quantity of data</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">全年在线走势</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-purple-400 glow-purple font-display">9.2%</span>
                <p className="text-[8px] text-slate-500">Jan→Dec 回落</p>
              </div>
            </div>

            <div className="h-16 mt-3 w-full">
              <Sparkline 
                data={processedData.map((d) => d.avgVal)} 
                color="#26e3ff" 
                height={55}
                dualData={processedData.map((d) => d.peakVal)}
                dualColor="#cf32ff"
              />
            </div>
            
            <div className="flex gap-4 text-[9px] text-slate-500 justify-end mt-2 font-mono">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span> 
                Avg
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span> 
                Peak
              </span>
            </div>
          </div>

          {/* Peak Moment 高亮卡片 (配备动态同步仪表盘) */}
          <div className="card-bg p-5 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-xs text-slate-500">Peak Moment</p>
              <p className="text-4xl font-black text-white mt-1 font-display">
                {dataset[selectedMonthIndex]?.month || '3月'}
              </p>
              <p className="text-lg font-bold text-cyan-400 glow-cyan mt-1 font-mono">
                {Math.round(processedData[selectedMonthIndex]?.peakVal || 0).toLocaleString()}
              </p>
              <p className="text-[9px] text-slate-500 mt-2">年度最高并发在线</p>
            </div>
            
            <PeakGauge 
              avgVal={processedData[selectedMonthIndex]?.avgVal || 0}
              peakVal={processedData[selectedMonthIndex]?.peakVal || 0}
            />
          </div>

          {/* Key Events 核心流量大事件 */}
          <div className="card-bg p-4 rounded-2xl flex-1 flex flex-col justify-between min-h-[280px]">
            <div>
              <h3 className="text-xs font-bold text-slate-400 tracking-wider">Key Events</h3>
              <p className="text-[10px] text-slate-500 mt-0.5">核心流量驱动事件</p>
            </div>

            <div className="space-y-2 mt-2 text-[10px]">
              {keyEvents.map((evt) => {
                const isActive = selectedMonthIndex === evt.idx;
                return (
                  <div 
                    key={evt.idx}
                    onClick={() => setSelectedMonthIndex(evt.idx)} 
                    className={`flex items-start gap-2.5 cursor-pointer p-1 rounded transition-all ${
                      isActive ? 'bg-white/5 border border-white/10' : 'hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full mt-1 ${evt.color}`}></span>
                    <div className="flex-1">
                      <div className="flex justify-between font-bold text-slate-200">
                        <span>{evt.badge}</span>
                        <span className="text-[8px] text-slate-500 font-sans">{evt.info}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 12 组官方更新真实原画自动轮播卡片 */}
            <div className="mt-2.5 pt-2.5 border-t border-white/5 relative group overflow-hidden rounded-xl h-24">
              <img 
                src={currentPromo.url} 
                alt={currentPromo.title} 
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-xl transition-opacity duration-300 opacity-80 group-hover:opacity-100 scale-100 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent flex flex-col justify-end p-2">
                <div className="flex justify-between items-end">
                  <div>
                    <span className="text-[7px] bg-amber-500/10 text-amber-400 border border-amber-500/25 px-1 rounded-full font-bold uppercase tracking-wider">
                      {currentPromo.tag}
                    </span>
                    <p className="text-[10px] font-extrabold text-white mt-0.5 truncate max-w-[150px]">
                      {currentPromo.title}
                    </p>
                  </div>
                  <span className="text-[8px] text-slate-400">
                    <i className="fa-solid fa-gamepad mr-0.5" /> 官方真实主宣图
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </main>

      {/* Settings configuration Drawer controller */}
      <SettingsDrawer 
        isOpen={isDrawerOpen}
        setIsOpen={setIsDrawerOpen}
        simulating={simulating}
        setSimulating={setSimulating}
        varianceRatio={varianceRatio}
        setVarianceRatio={setVarianceRatio}
        onReset={resetToDefault}
      />
    </div>
  );
}

import React, { useState } from 'react';
import {
  TrendingUp,
  BarChart3,
  Calendar,
  AlertOctagon,
  Clock,
  ArrowUpRight,
  Info,
} from 'lucide-react';
import {
  BOTTLENECK_METRICS,
  DEMAND_HEATMAP_DATA,
  HOURLY_CAMPUS_WAIT_TREND,
} from '../../data/mockCampusData';
import { useQueue } from '../../context/QueueContext';

export const BottleneckIntelligence: React.FC = () => {
  const { services } = useQueue();
  const [selectedHeatmapCell, setSelectedHeatmapCell] = useState<{
    day: string;
    hourLabel: string;
    queueCount: number;
    status: string;
  } | null>(null);

  // Dynamic bar chart data from active services
  const serviceList = Object.values(services);
  const maxQueue = Math.max(...serviceList.map((s) => s.queueLength), 40);

  // Line chart coordinates calculation
  const chartWidth = 600;
  const chartHeight = 220;
  const paddingX = 40;
  const paddingY = 30;
  const plotWidth = chartWidth - paddingX * 2;
  const plotHeight = chartHeight - paddingY * 2;

  const maxTrendWait = 35;
  const points = HOURLY_CAMPUS_WAIT_TREND.map((item, idx) => {
    const x = paddingX + (idx / (HOURLY_CAMPUS_WAIT_TREND.length - 1)) * plotWidth;
    const y = chartHeight - paddingY - (item.waitTime / maxTrendWait) * plotHeight;
    return { ...item, x, y };
  });

  const pathD = points.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`;

  // Heatmap grouping by Day
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;
  const hours = [9, 10, 11, 12, 13, 14, 15, 16];

  const getHeatmapColor = (intensity: number) => {
    if (intensity >= 85) return 'bg-rose-500 text-white';
    if (intensity >= 70) return 'bg-amber-500 text-white';
    if (intensity >= 45) return 'bg-blue-400 text-slate-900';
    return 'bg-emerald-300 text-emerald-950';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Wait-Time Analytics</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Identify peak hours, high-demand services, and staffing gaps across campus.
          </p>
        </div>

        <p className="text-xs text-slate-600 shrink-0">
          Peak window: <span className="font-semibold text-rose-700">10:30 AM – 12:45 PM</span>
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">Longest queue</span>
          <p className="text-base font-semibold text-slate-900">Administration Office</p>
          <p className="text-xs text-rose-700">38 in line · 34 min avg</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">Peak hours</span>
          <p className="text-base font-semibold text-slate-900">11:00 AM – 1:00 PM</p>
          <p className="text-xs text-amber-700">Class breaks & dining rush</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">Staffing shortfall</span>
          <p className="text-base font-semibold text-slate-900">Admin (-2 counters)</p>
          <p className="text-xs text-slate-600">Canteen (-1 counter)</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">Busiest days</span>
          <p className="text-base font-semibold text-slate-900">Mon & Wed</p>
          <p className="text-xs text-slate-600">Quietest: Friday afternoon</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Waiting Time by Hour (Line Chart) */}
        <div className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>Waiting Time by Hour (All Campus Services)</span>
              </h3>
              <p className="text-xs text-slate-500">Historical average waiting minutes between 8 AM and 6 PM</p>
            </div>
            <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
              Peak: 26.8m at 11 AM
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-48 select-none"
            >
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[10, 20, 30].map((val) => {
                const y = chartHeight - paddingY - (val / maxTrendWait) * plotHeight;
                return (
                  <g key={val}>
                    <line
                      x1={paddingX}
                      y1={y}
                      x2={chartWidth - paddingX}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeWidth="1"
                    />
                    <text
                      x={paddingX - 8}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      fill="#94A3B8"
                      fontFamily="monospace"
                    >
                      {val}m
                    </text>
                  </g>
                );
              })}

              {/* Area fill */}
              <path d={areaD} fill="url(#areaGradient)" />

              {/* Trend line */}
              <path
                d={pathD}
                fill="none"
                stroke="#6366F1"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Points */}
              {points.map((pt, i) => (
                <g key={i} className="group cursor-pointer">
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.hour === '11 AM' ? 5 : 3.5}
                    fill={pt.hour === '11 AM' ? '#EF4444' : '#6366F1'}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.x}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#64748B"
                    fontFamily="monospace"
                  >
                    {pt.hour}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Chart 2: Average Queue by Service (Bar Chart) */}
        <div className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <span>Live Queue Length by Service</span>
              </h3>
              <p className="text-xs text-slate-500">Number of students currently queued vs. capacity limit</p>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Red line: Over-capacity threshold (25)
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {serviceList.map((service) => {
              const percent = Math.min(100, Math.round((service.queueLength / maxQueue) * 100));
              const isOver = service.queueLength > 25;

              return (
                <div key={service.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{service.shortName}</span>
                    <span className="font-mono text-slate-600">
                      <strong className={`font-bold ${isOver ? 'text-rose-600' : 'text-slate-900'}`}>
                        {service.queueLength}
                      </strong>{' '}
                      waiting ({service.activeCounters} counters)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOver ? 'bg-rose-500' : service.queueLength > 15 ? 'bg-amber-500' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${Math.max(4, percent)}%` }}
                    />
                    {/* Capacity Warning Threshold Marker at ~55% */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-rose-400 z-10"
                      style={{ left: '55%' }}
                      title="Congestion Threshold: 25 students"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Heatmap: Campus Demand Heatmap (Day x Hour) */}
      <div className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>Campus Demand Heatmap (Day × Hour)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated historical student arrival congestion across weekdays
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Demand Intensity:</span>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-emerald-300" title="Low Demand (<40%)" />
              <span className="w-3 h-3 rounded bg-blue-400" title="Moderate (40-69%)" />
              <span className="w-3 h-3 rounded bg-amber-500" title="High (70-84%)" />
              <span className="w-3 h-3 rounded bg-rose-500" title="Extreme Surge (85-100%)" />
            </div>
          </div>
        </div>

        {/* Heatmap Table Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-xs font-semibold text-slate-400 text-left w-16">Day</th>
                {hours.map((h) => (
                  <th key={h} className="p-2 text-xs font-semibold text-slate-500 font-mono">
                    {h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day} className="border-t border-slate-100">
                  <td className="p-2 text-xs font-bold text-slate-700 text-left font-mono">{day}</td>
                  {hours.map((h) => {
                    const cell = DEMAND_HEATMAP_DATA.find((c) => c.day === day && c.hour === h) || {
                      intensity: 20,
                      queueCount: 5,
                      status: 'Low',
                      hourLabel: `${h}`,
                      day,
                    };

                    return (
                      <td key={h} className="p-1">
                        <button
                          onClick={() =>
                            setSelectedHeatmapCell({
                              day,
                              hourLabel: `${h > 12 ? `${h - 12} PM` : `${h} AM`}`,
                              queueCount: cell.queueCount,
                              status: cell.status,
                            })
                          }
                          className={`w-full py-2.5 rounded-lg text-[10px] font-mono font-bold transition-transform hover:scale-105 ${getHeatmapColor(
                            cell.intensity
                          )}`}
                          title={`${day} at ${h}:00 — ~${cell.queueCount} students waiting (${cell.intensity}% intensity)`}
                        >
                          {cell.intensity}%
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Selected Heatmap Cell Callout */}
        {selectedHeatmapCell && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between text-slate-700 animate-in fade-in duration-150">
            <span>
              Selected Time Block: <strong className="font-semibold text-slate-900">{selectedHeatmapCell.day} {selectedHeatmapCell.hourLabel}</strong> — Status:{' '}
              <strong className="text-rose-600">{selectedHeatmapCell.status}</strong> (~{selectedHeatmapCell.queueCount} students queued)
            </span>
            <button
              onClick={() => setSelectedHeatmapCell(null)}
              className="text-slate-400 hover:text-slate-600 font-semibold"
            >
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

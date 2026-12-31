import React, { useState } from 'react';
import { TrendingDown, CheckCircle2 } from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { ServiceId } from '../../types/queue';
import { runWhatIfSimulation } from '../../services/aiPredictionEngine';

export const WhatIfSimulator: React.FC = () => {
  const { services, updateServiceCapacity } = useQueue();
  const [selectedServiceId, setSelectedServiceId] = useState<ServiceId>('admin');

  const activeService = services[selectedServiceId];

  const [plannedCounters, setPlannedCounters] = useState<number>(activeService.activeCounters);
  const [plannedServiceTime, setPlannedServiceTime] = useState<number>(activeService.averageServiceTime);
  const [expectedDemand, setExpectedDemand] = useState<number>(35);
  const [isApplied, setIsApplied] = useState<boolean>(false);

  const handleServiceChange = (id: ServiceId) => {
    setSelectedServiceId(id);
    const s = services[id];
    setPlannedCounters(s.activeCounters);
    setPlannedServiceTime(s.averageServiceTime);
    setIsApplied(false);
  };

  const result = runWhatIfSimulation({
    queueLength: activeService.queueLength,
    currentCounters: activeService.activeCounters,
    newCounters: plannedCounters,
    currentAvgServiceTime: activeService.averageServiceTime,
    newAvgServiceTime: plannedServiceTime,
    expectedDemandRate: expectedDemand,
    surgeFactor: activeService.historicalSurgeFactor,
  });

  const handleApply = () => {
    updateServiceCapacity(selectedServiceId, plannedCounters, plannedServiceTime);
    setIsApplied(true);
    setTimeout(() => setIsApplied(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Capacity Planning</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Forecast wait-time impact before adjusting counter staffing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="service-select" className="text-xs font-medium text-slate-600">
            Service
          </label>
          <select
            id="service-select"
            value={selectedServiceId}
            onChange={(e) => handleServiceChange(e.target.value as ServiceId)}
            className="text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {Object.values(services).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.queueLength} waiting)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Staffing Parameters</h3>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {activeService.queueLength} currently waiting
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-slate-800">Active counters</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {plannedCounters} (current: {activeService.activeCounters})
              </span>
            </div>
            <input
              type="range"
              min="1"
              max={activeService.maxCounters + 2}
              step="1"
              value={plannedCounters}
              onChange={(e) => {
                setPlannedCounters(parseInt(e.target.value, 10));
                setIsApplied(false);
              }}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-slate-800">Average service time</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {plannedServiceTime.toFixed(1)} min
              </span>
            </div>
            <input
              type="range"
              min="1.0"
              max="6.0"
              step="0.2"
              value={plannedServiceTime}
              onChange={(e) => {
                setPlannedServiceTime(parseFloat(e.target.value));
                setIsApplied(false);
              }}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-slate-800">Expected arrival rate</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {expectedDemand} / hr
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="70"
              step="5"
              value={expectedDemand}
              onChange={(e) => {
                setExpectedDemand(parseInt(e.target.value, 10));
                setIsApplied(false);
              }}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
              Projected Impact
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-slate-500 block">Current wait</span>
                <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                  {result.currentWait} min
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Projected wait</span>
                <span className="text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
                  {result.simulatedWait} min
                </span>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
              <p className="text-sm font-semibold text-emerald-800 inline-flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4" />
                Estimated reduction: {result.savedMinutes} min ({result.percentReduction}%)
              </p>
              <p className="text-xs text-emerald-700">
                Throughput: {result.hourlyCapacityAfter}/hr (up from {result.hourlyCapacityBefore}/hr)
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {result.feasibilityAssessment}
            </p>
          </div>

          <button
            onClick={handleApply}
            disabled={isApplied}
            className={`w-full py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
              isApplied
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {isApplied ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Staffing updated</span>
              </>
            ) : (
              <span>Apply to Live Service</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

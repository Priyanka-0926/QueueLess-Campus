import React, { useState } from 'react';
import {
  Plus,
  Minus,
  FastForward,
  UserX,
  PauseCircle,
  PlayCircle,
  X,
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { PauseReason, ServiceId } from '../../types/queue';
import { BottleneckIntelligence } from './BottleneckIntelligence';
import { WhatIfSimulator } from './WhatIfSimulator';

const PAUSE_REASONS: PauseReason[] = ['Restocking', 'Break', 'Shift Change', 'Maintenance'];

interface AdminDashboardProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentTab,
  onSelectTab,
}) => {
  const {
    services,
    adminProfile,
    advanceQueue,
    callNextAtDesk,
    markNoShow,
    pauseCounter,
    resumeCounter,
    updateServiceCapacity,
    aiInsights,
  } = useQueue();

  const [deskFilter, setDeskFilter] = useState<'all' | ServiceId>('all');
  const [pausingDeskKey, setPausingDeskKey] = useState<string | null>(null);

  const serviceList = Object.values(services);

  const totalStudentsWaiting = serviceList.reduce((acc, s) => acc + s.queueLength, 0);
  const activeQueuesCount = serviceList.filter((s) => s.queueLength > 0).length;
  const avgWaitTime = (
    serviceList.reduce((acc, s) => acc + s.estimatedWait, 0) / serviceList.length
  ).toFixed(1);

  const longestService = [...serviceList].sort((a, b) => b.estimatedWait - a.estimatedWait)[0];
  const overloadedCount = serviceList.filter(
    (s) => s.status === 'Very Busy' || s.status === 'Busy'
  ).length;
  const pausedTotalCount = serviceList.reduce(
    (acc, s) => acc + (s.desks || []).filter((d) => d.status === 'paused').length,
    0
  );

  const filteredServices =
    deskFilter === 'all' ? serviceList : serviceList.filter((s) => s.id === deskFilter);

  const getStatusTextClass = (status: string) => {
    switch (status) {
      case 'Low':
        return 'text-emerald-700';
      case 'Moderate':
        return 'text-blue-700';
      case 'Busy':
        return 'text-amber-700';
      default:
        return 'text-rose-700';
    }
  };

  return (
    <div className="space-y-8 pb-6 md:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Operations Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {adminProfile.department} · {adminProfile.name}
          </p>
        </div>

        <button
          onClick={() => advanceQueue()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shrink-0 w-full sm:w-auto"
        >
          <FastForward className="w-4 h-4" />
          <span>Call Next Student</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 block">Waiting now</span>
          <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-1 block">
            {totalStudentsWaiting}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 block">Average wait</span>
          <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-1 block">
            {avgWaitTime} <span className="text-xs font-sans font-normal text-slate-500">min</span>
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 block">Active queues</span>
          <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-1 block">
            {activeQueuesCount}/{serviceList.length}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 block">Longest queue</span>
          <span className="text-sm font-semibold text-slate-900 mt-1 block truncate">
            {longestService.shortName}
          </span>
          <span className="text-xs font-mono text-rose-700 tabular-nums">
            {longestService.estimatedWait} min
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 block">Busy services</span>
          <span className="text-2xl font-semibold text-rose-700 font-mono tabular-nums mt-1 block">
            {overloadedCount}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 block">Paused desks</span>
          <span
            className={`text-2xl font-semibold font-mono tabular-nums mt-1 block ${
              pausedTotalCount > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {pausedTotalCount}
          </span>
        </div>
      </div>

      {currentTab === 'overview' && (
        <div className="space-y-8">
          {/* Live "Now Serving" Desk Controls */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Now Serving Desk Controls</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Call the next student, record a no-show, or pause a counter. Wait times update across campus immediately.
                </p>
              </div>
            </div>

            {/* Service filter row */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              <button
                onClick={() => setDeskFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  deskFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                All Services
              </button>
              {serviceList.map((s) => {
                const pausedHere = (s.desks || []).filter((d) => d.status === 'paused').length;
                return (
                  <button
                    key={s.id}
                    onClick={() => setDeskFilter(s.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                      deskFilter === s.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{s.shortName}</span>
                    {pausedHere > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          deskFilter === s.id ? 'bg-amber-400' : 'bg-amber-500'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Desk control strip cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredServices.flatMap((service) =>
                (service.desks || []).map((desk) => {
                  const deskKey = `${service.id}-${desk.deskNumber}`;
                  const isPaused = desk.status === 'paused';
                  const isPickingReason = pausingDeskKey === deskKey;

                  return (
                    <div
                      key={deskKey}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                        isPaused
                          ? 'bg-amber-50/50 border-amber-300'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="font-medium text-slate-800 truncate">
                              {service.shortName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="shrink-0">Counter {desk.deskNumber}</span>
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-2.5">
                            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                              {desk.servingTicket}
                            </span>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {service.queueLength} waiting
                            </span>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            isPaused ? 'text-amber-800' : 'text-emerald-700'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isPaused ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                          {isPaused ? 'Paused' : 'Open'}
                        </span>
                      </div>

                      {isPaused ? (
                        <div className="space-y-3 pt-2 border-t border-amber-200/80">
                          <p className="text-xs text-amber-900">
                            Reason: <span className="font-semibold">{desk.pauseReason || 'Break'}</span>
                            {desk.pausedAt ? <span className="text-amber-700"> · since {desk.pausedAt}</span> : null}
                          </p>
                          <button
                            onClick={() => resumeCounter(service.id, desk.deskNumber)}
                            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>Resume Counter</span>
                          </button>
                        </div>
                      ) : isPickingReason ? (
                        <div className="space-y-2.5 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-700">
                              Select pause reason
                            </span>
                            <button
                              onClick={() => setPausingDeskKey(null)}
                              className="p-0.5 text-slate-400 hover:text-slate-700"
                              aria-label="Cancel pause"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {PAUSE_REASONS.map((reason) => (
                              <button
                                key={reason}
                                onClick={() => {
                                  pauseCounter(service.id, desk.deskNumber, reason);
                                  setPausingDeskKey(null);
                                }}
                                className="py-1.5 px-2 text-xs font-medium text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors text-left"
                              >
                                {reason}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                          <button
                            onClick={() => callNextAtDesk(service.id, desk.deskNumber)}
                            disabled={service.queueLength <= 0}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <FastForward className="w-3.5 h-3.5" />
                            <span>Call Next</span>
                          </button>
                          <button
                            onClick={() => markNoShow(service.id, desk.deskNumber)}
                            disabled={service.queueLength <= 0}
                            className="inline-flex items-center justify-center gap-1 py-2 px-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
                            title="Mark current student as no-show"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>No-Show</span>
                          </button>
                          <button
                            onClick={() => setPausingDeskKey(deskKey)}
                            className="inline-flex items-center justify-center gap-1 py-2 px-2.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors whitespace-nowrap"
                            title="Pause this counter"
                          >
                            <PauseCircle className="w-3.5 h-3.5" />
                            <span>Pause</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Live Queue Monitor Table (Desktop) + Stacked Cards (Mobile) */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Queue Monitor</h2>
              <span className="text-xs text-slate-500">Live counter allocation</span>
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Service</th>
                    <th className="py-3 px-4 text-right">Queue</th>
                    <th className="py-3 px-4 text-right">Est. Wait</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Served / No-Show</th>
                    <th className="py-3 px-5 text-right">Counters</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {serviceList.map((service) => {
                    const desks = service.desks || [];
                    const openCount = desks.filter((d) => d.status === 'active').length;
                    const pausedCount = desks.filter((d) => d.status === 'paused').length;
                    return (
                      <tr key={service.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5">
                          <span className="font-medium text-slate-900 block">{service.name}</span>
                          <span className="text-xs text-slate-500 font-mono">
                            Now serving {service.currentServedTicket}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-900 tabular-nums">
                          {service.queueLength}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-900 tabular-nums">
                          {service.estimatedWait} min
                        </td>
                        <td className={`py-3.5 px-4 text-xs font-semibold ${getStatusTextClass(service.status)}`}>
                          {openCount === 0 && service.queueLength > 0 ? 'All Paused' : service.status}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-500 tabular-nums">
                          {service.totalServedToday}
                          <span className="text-slate-300 mx-1">/</span>
                          <span className={service.noShowCount ? 'text-amber-700' : 'text-slate-400'}>
                            {service.noShowCount || 0}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => updateServiceCapacity(service.id, service.activeCounters - 1)}
                              disabled={service.activeCounters <= 1}
                              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                              aria-label={`Remove counter from ${service.shortName}`}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <div className="w-16 text-center">
                              <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums block">
                                {openCount}/{service.activeCounters}
                              </span>
                              {pausedCount > 0 && (
                                <span className="text-[10px] text-amber-700 block">
                                  {pausedCount} paused
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => updateServiceCapacity(service.id, service.activeCounters + 1)}
                              disabled={service.activeCounters >= service.maxCounters + 2}
                              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                              aria-label={`Add counter to ${service.shortName}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {serviceList.map((service) => {
                const desks = service.desks || [];
                const openCount = desks.filter((d) => d.status === 'active').length;
                const pausedCount = desks.filter((d) => d.status === 'paused').length;
                return (
                  <div key={service.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 truncate">
                          {service.name}
                        </h3>
                        <p className="text-xs text-slate-500 font-mono">
                          Serving {service.currentServedTicket}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold shrink-0 ${getStatusTextClass(service.status)}`}>
                        {openCount === 0 && service.queueLength > 0 ? 'All Paused' : service.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500 block">Queue</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {service.queueLength}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Est. Wait</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {service.estimatedWait}m
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">No-Show</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {service.noShowCount || 0}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-xs text-slate-600">
                        {openCount}/{service.activeCounters} open
                        {pausedCount > 0 && (
                          <span className="text-amber-700 font-medium"> · {pausedCount} paused</span>
                        )}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateServiceCapacity(service.id, service.activeCounters - 1)}
                          disabled={service.activeCounters <= 1}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 disabled:opacity-40"
                          aria-label={`Remove counter from ${service.shortName}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => updateServiceCapacity(service.id, service.activeCounters + 1)}
                          disabled={service.activeCounters >= service.maxCounters + 2}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 disabled:opacity-40"
                          aria-label={`Add counter to ${service.shortName}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Operational Insights Summary */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Key Recommendations</h2>
              <button
                onClick={() => onSelectTab('whatif')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
              >
                Open capacity planner &rarr;
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {aiInsights.slice(0, 2).map((insight) => (
                <div
                  key={insight.id}
                  className="p-5 rounded-xl bg-white border border-slate-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{insight.title}</h3>
                    {insight.impactMinutes > 0 && (
                      <span className="text-xs font-mono font-semibold text-emerald-700 shrink-0">
                        -{insight.impactMinutes}m
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{insight.message}</p>
                  <p className="text-xs text-slate-800 font-medium pt-1">
                    {insight.actionableRecommendation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {currentTab === 'bottlenecks' && <BottleneckIntelligence />}

      {currentTab === 'whatif' && <WhatIfSimulator />}

      {currentTab === 'insights' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Operational Insights</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Staffing and demand recommendations based on current campus activity.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiInsights.map((insight) => (
              <div
                key={insight.id}
                className="p-5 rounded-xl bg-white border border-slate-200 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{insight.title}</h3>
                  {insight.impactMinutes > 0 && (
                    <span className="text-xs font-mono font-semibold text-emerald-700 shrink-0">
                      -{insight.impactMinutes}m est.
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{insight.message}</p>
                <p className="text-xs font-medium text-indigo-700 pt-1">
                  Recommendation: {insight.actionableRecommendation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

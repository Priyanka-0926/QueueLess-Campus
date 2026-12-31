import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  BookOpen,
  Coffee,
  CheckSquare,
  Clock,
  MapPin,
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { PRODUCTIVITY_SUGGESTIONS } from '../../data/mockCampusData';
import { ProductivitySuggestion } from '../../types/queue';

export const ProductivityPanel: React.FC = () => {
  const { activeTicket, services } = useQueue();
  const availableMinutes = activeTicket ? activeTicket.estimatedWait : 25;

  const [activeTimerSeconds, setActiveTimerSeconds] = useState<number>(availableMinutes * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [completedSuggestions, setCompletedSuggestions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveTimerSeconds(availableMinutes * 60);
    setIsTimerRunning(false);
  }, [availableMinutes]);

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setActiveTimerSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const toggleTask = (id: string) => {
    setCompletedSuggestions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const minutesRemaining = Math.floor(activeTimerSeconds / 60);
  const secondsRemaining = activeTimerSeconds % 60;
  const formattedTime = `${String(minutesRemaining).padStart(2, '0')}:${String(secondsRemaining).padStart(2, '0')}`;

  const filteredSuggestions = PRODUCTIVITY_SUGGESTIONS.filter((s) => {
    if (selectedCategory === 'All') return true;
    return s.category === selectedCategory;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Your Time Matters
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {activeTicket ? (
              <>
                You have approximately{' '}
                <span className="font-semibold text-slate-900 font-mono">{activeTicket.estimatedWait} minutes</span>{' '}
                before your turn for {activeTicket.serviceName}.
              </>
            ) : (
              'Optional ideas for how to spend your time while waiting in a virtual queue.'
            )}
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex items-center gap-4 shrink-0">
          <div>
            <span className="text-xs text-slate-500 block">Timer</span>
            <span className="text-2xl font-semibold font-mono text-slate-900 tabular-nums">
              {formattedTime}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsTimerRunning((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
            >
              {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isTimerRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              onClick={() => {
                setIsTimerRunning(false);
                setActiveTimerSeconds(availableMinutes * 60);
              }}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
              aria-label="Reset timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Recommended Activities Near You</h3>
          <p className="text-xs text-slate-500">Curated micro-tasks calibrated to your remaining wait window</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
          {['All', 'Study', 'Quick Errand', 'Wellness', 'Campus Life'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Suggestions Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuggestions.map((item) => {
          const isDone = completedSuggestions[item.id];
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-5 transition-all flex flex-col justify-between ${
                isDone
                  ? 'bg-emerald-50/50 border-emerald-200 opacity-80'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-1 text-xs font-mono font-bold text-slate-700">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>~{item.minTime} min</span>
                  </div>
                </div>

                <h4 className={`text-sm font-bold ${isDone ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                  {item.title}
                </h4>

                <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate max-w-[170px]">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{item.locationTag}</span>
                </div>

                <button
                  onClick={() => toggleTask(item.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>{isDone ? 'Done' : 'Mark Done'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Low-Queue Alternative Services Recommendation */}
      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Nearby Low-Congestion Campus Desks
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.values(services)
            .filter((s) => s.status === 'Low' || s.estimatedWait <= 6)
            .map((s) => (
              <div key={s.id} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900">{s.name}</p>
                  <p className="text-[11px] text-slate-500">{s.queueLength} waiting · {s.walkingMinutesFromQuad} min walk</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-600 font-mono">
                    ~{s.estimatedWait}m wait
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

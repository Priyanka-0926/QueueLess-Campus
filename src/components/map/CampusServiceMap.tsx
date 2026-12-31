import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  Users,
  Compass,
  Sparkles,
  Info,
  Maximize2,
  Navigation,
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { CampusService, CongestionStatus } from '../../types/queue';

interface CampusServiceMapProps {
  onSelectService: (service: CampusService) => void;
}

export const CampusServiceMap: React.FC<CampusServiceMapProps> = ({
  onSelectService,
}) => {
  const { services } = useQueue();
  const [hoveredService, setHoveredService] = useState<CampusService | null>(null);

  const getStatusColor = (status: CongestionStatus) => {
    switch (status) {
      case 'Low':
        return {
          fill: '#10B981', // emerald-500
          border: '#059669',
          glow: 'rgba(16, 185, 129, 0.4)',
          text: 'text-emerald-700',
          bg: 'bg-emerald-50',
        };
      case 'Moderate':
        return {
          fill: '#3B82F6', // blue-500
          border: '#2563EB',
          glow: 'rgba(59, 130, 246, 0.4)',
          text: 'text-blue-700',
          bg: 'bg-blue-50',
        };
      case 'Busy':
        return {
          fill: '#F59E0B', // amber-500
          border: '#D97706',
          glow: 'rgba(245, 158, 11, 0.4)',
          text: 'text-amber-700',
          bg: 'bg-amber-50',
        };
      case 'Very Busy':
        return {
          fill: '#EF4444', // rose-500
          border: '#DC2626',
          glow: 'rgba(239, 68, 68, 0.4)',
          text: 'text-rose-700',
          bg: 'bg-rose-50',
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* Map Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Campus Map</h1>
          <p className="text-sm text-slate-500 mt-1">
            Click any building marker to view details or join its virtual queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Low
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            Moderate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Busy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            Very Busy
          </span>
        </div>
      </div>

      {/* Stylized SVG Map Container */}
      <div className="relative w-full rounded-2xl sm:rounded-3xl bg-slate-900 border border-slate-800 shadow-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 1000 600"
            className="w-full min-w-[640px] sm:min-w-0 h-auto block select-none"
            preserveAspectRatio="xMidYMid meet"
          >
          {/* Subtle Campus Grid & Walkways Background */}
          <defs>
            <pattern id="campusGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1E293B" strokeWidth="1" opacity="0.6" />
            </pattern>
            {/* Building Gradients */}
            <linearGradient id="buildingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>

          {/* Background grid */}
          <rect width="1000" height="600" fill="#0B132B" />
          <rect width="1000" height="600" fill="url(#campusGrid)" />

          {/* Central Quad Green Grass Zone */}
          <ellipse cx="500" cy="300" rx="340" ry="180" fill="#064E3B" opacity="0.35" />
          <ellipse cx="500" cy="300" rx="280" ry="140" fill="#065F46" opacity="0.25" />

          {/* Campus Paved Walkways */}
          {/* Main Diagonal & Cross Paths */}
          <path d="M 120 100 L 880 500" stroke="#334155" strokeWidth="18" strokeLinecap="round" opacity="0.5" />
          <path d="M 880 100 L 120 500" stroke="#334155" strokeWidth="18" strokeLinecap="round" opacity="0.5" />
          <path d="M 500 50 L 500 550" stroke="#334155" strokeWidth="14" strokeLinecap="round" opacity="0.5" />
          <path d="M 50 300 L 950 300" stroke="#334155" strokeWidth="14" strokeLinecap="round" opacity="0.5" />

          {/* Central Fountain / Quad Monument */}
          <circle cx="500" cy="300" r="26" fill="#1E293B" stroke="#38BDF8" strokeWidth="3" opacity="0.8" />
          <circle cx="500" cy="300" r="10" fill="#38BDF8" opacity="0.9" />
          <text x="500" y="340" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="sans-serif" fontWeight="600">
            Main Quad Lawn (Your Location)
          </text>

          {/* Building Outlines & Labels */}
          {/* Student Union (Canteen) */}
          <rect x="180" y="140" width="160" height="110" rx="12" fill="url(#buildingGrad)" stroke="#334155" strokeWidth="2" />
          <text x="260" y="170" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="700">Student Union</text>
          <text x="260" y="188" textAnchor="middle" fill="#64748B" fontSize="10">Dining & Lounges</text>

          {/* Chancellor Hall (Admin Office) */}
          <rect x="650" y="100" width="180" height="120" rx="12" fill="url(#buildingGrad)" stroke="#334155" strokeWidth="2" />
          <text x="740" y="135" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="700">Chancellor Hall</text>
          <text x="740" y="153" textAnchor="middle" fill="#64748B" fontSize="10">Registrar & Student Affairs</text>

          {/* Central Academic Library */}
          <rect x="420" y="380" width="160" height="130" rx="12" fill="url(#buildingGrad)" stroke="#334155" strokeWidth="2" />
          <text x="500" y="420" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="700">Library Tower</text>
          <text x="500" y="438" textAnchor="middle" fill="#64748B" fontSize="10">Research & Circulation</text>

          {/* Turing Engineering Hall (Lab) */}
          <rect x="740" y="360" width="170" height="120" rx="12" fill="url(#buildingGrad)" stroke="#334155" strokeWidth="2" />
          <text x="825" y="395" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="700">Turing Complex</text>
          <text x="825" y="413" textAnchor="middle" fill="#64748B" fontSize="10">High-Performance Labs</text>

          {/* Tech Atrium (Help Desk) */}
          <rect x="140" y="380" width="150" height="110" rx="12" fill="url(#buildingGrad)" stroke="#334155" strokeWidth="2" />
          <text x="215" y="415" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="700">Tech Center</text>
          <text x="215" y="433" textAnchor="middle" fill="#64748B" fontSize="10">IT Support & Credentials</text>

          {/* Print Express Wing */}
          <rect x="580" y="460" width="130" height="90" rx="10" fill="url(#buildingGrad)" stroke="#334155" strokeWidth="2" />
          <text x="645" y="495" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="700">Print Central</text>
          <text x="645" y="510" textAnchor="middle" fill="#64748B" fontSize="9">Reprographics Hub</text>

          {/* Interactive Service Markers */}
          {Object.values(services).map((service) => {
            // Map coordinates: x 0..100 -> 0..1000, y 0..100 -> 0..600
            const cx = service.coordinates.x * 10;
            const cy = service.coordinates.y * 6;
            const style = getStatusColor(service.status);
            const isHovered = hoveredService?.id === service.id;

            return (
              <g
                key={service.id}
                className="cursor-pointer transition-transform duration-200"
                onClick={() => onSelectService(service)}
                onMouseEnter={() => setHoveredService(service)}
                onMouseLeave={() => setHoveredService(null)}
              >
                {/* Glowing Pulse Ring for High Congestion */}
                {service.status === 'Very Busy' && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 38 : 28}
                    fill={style.fill}
                    opacity="0.3"
                    className="animate-ping"
                  />
                )}

                {/* Outer halo */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 26 : 20}
                  fill={style.fill}
                  opacity="0.25"
                  className="transition-all duration-200"
                />

                {/* Main Node Circle */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 17 : 14}
                  fill={style.fill}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  className="transition-all duration-200"
                />

                {/* Queue count in marker */}
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {service.queueLength}
                </text>

                {/* Marker Label Tag */}
                <g transform={`translate(${cx - 55}, ${cy - (isHovered ? 45 : 38)})`}>
                  <rect
                    width="110"
                    height="24"
                    rx="6"
                    fill="#0F172A"
                    stroke={style.fill}
                    strokeWidth="1.5"
                    opacity="0.95"
                  />
                  <text
                    x="55"
                    y="15"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    {service.shortName} · ~{service.estimatedWait}m
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
        </div>

        {/* Hovered Service Card Overlay in bottom left of map */}
        {hoveredService ? (
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-xs bg-slate-900/90 backdrop-blur-md border border-slate-700 p-3.5 rounded-2xl text-white shadow-xl text-xs space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-100">{hoveredService.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                  getStatusColor(hoveredService.status).bg
                } ${getStatusColor(hoveredService.status).text}`}
              >
                {hoveredService.status}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400 font-mono">
              <span>{hoveredService.queueLength} waiting</span>
              <span className="text-indigo-400 font-bold">~{hoveredService.estimatedWait} min wait</span>
              <span>{hoveredService.activeCounters} counters</span>
            </div>
            <p className="text-[11px] text-slate-300 line-clamp-1">{hoveredService.aiExplanation}</p>
            <p className="text-[10px] text-indigo-300 font-semibold">Click to open virtual ticket</p>
          </div>
        ) : (
          <div className="absolute bottom-3 left-4 text-xs text-slate-300 bg-slate-900/75 px-3 py-1.5 rounded-lg">
            Select a marker to view details and join its queue
          </div>
        )}
      </div>
    </div>
  );
};

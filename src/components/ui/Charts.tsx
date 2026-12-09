'use client';

import React from 'react';
import { SeverityDistribution, TimeSeriesData, ZoneActivity } from '@/types';

const CHART_COLORS = {
  critical: '#dc3c3d',
  serious: '#f18a59',
  warning: '#fbb315',
  info: '#338ced',
  responseTime: '#38bdf8',
  grid: '#1e293b',
  axis: '#475569',
  textPrimary: '#f1f5f9',
  textSecondary: '#94a3b8',
  surface: '#0f172a',
};

interface SeverityChartProps {
  data: SeverityDistribution;
  className?: string;
}

export function SeverityChart({ data, className = '' }: SeverityChartProps) {
  const total = data.critical + data.serious + data.warning + data.info;
  const allSegments = [
    { key: 'critical', value: data.critical, label: 'Critical', color: CHART_COLORS.critical },
    { key: 'serious', value: data.serious, label: 'Serious', color: CHART_COLORS.serious },
    { key: 'warning', value: data.warning, label: 'Warning', color: CHART_COLORS.warning },
    { key: 'info', value: data.info, label: 'Info', color: CHART_COLORS.info },
  ];
  const activeSegments = allSegments.filter((s) => s.value > 0);
  const radius = 72;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-200">Emergency Severity Distribution</h3>
        <span className="text-xs font-mono text-slate-400 tabular-nums">{total} incidents</span>
      </div>

      {/* Donut Chart */}
      <div className="relative flex items-center justify-center min-h-[190px] mb-5">
        <svg
          viewBox="0 0 200 200"
          className="w-44 h-44 transform -rotate-90"
          role="img"
          aria-label={`Severity breakdown: ${data.critical} critical, ${data.serious} serious, ${data.warning} warning, ${data.info} info`}
        >
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="#1e293b"
            strokeWidth="28"
          />
          {total > 0 &&
            activeSegments.map((segment, index) => {
              const percentage = segment.value / total;
              const strokeDasharray = `${percentage * circumference} ${circumference}`;
              const strokeDashoffset = activeSegments
                .slice(0, index)
                .reduce((acc, s) => acc + (s.value / total) * circumference, 0);

              return (
                <circle
                  key={segment.key}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="28"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={-strokeDashoffset}
                  className="transition-all duration-500"
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <p className="text-3xl font-mono font-bold text-white tabular-nums">{total}</p>
            <p className="text-[11px] text-slate-400 uppercase tracking-wider">Total</p>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2.5">
        {allSegments.map((segment) => {
          const pct = total > 0 ? Math.round((segment.value / total) * 100) : 0;
          return (
            <div
              key={segment.key}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950/50 border border-slate-800/80"
              style={{ opacity: segment.value > 0 ? 1 : 0.45 }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: segment.color }}
                />
                <span className="text-xs text-slate-300 font-medium truncate">
                  {segment.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="text-xs font-bold text-white">{segment.value}</span>
                <span className="text-[11px] text-slate-500">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ResponseTimeChartProps {
  data: TimeSeriesData[];
  className?: string;
}

export function ResponseTimeChart({ data, className = '' }: ResponseTimeChartProps) {
  const width = 440;
  const height = 220;
  const padding = { top: 20, right: 18, bottom: 34, left: 46 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  if (data.length === 0) {
    return (
      <div className={`w-full ${className}`}>
        <h3 className="text-sm font-semibold text-slate-200 mb-3">Avg Response Time (24h)</h3>
        <div className="h-48 flex items-center justify-center text-xs text-slate-500">
          No telemetry available
        </div>
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = maxValue - minValue || 1;

  const xScale = (index: number) =>
    data.length === 1 ? padding.left + innerWidth / 2 : padding.left + (index / (data.length - 1)) * innerWidth;
  const yScale = (value: number) =>
    padding.top + innerHeight - ((value - minValue) / valueRange) * innerHeight;

  const pathData = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yScale(d.value).toFixed(1)}`)
    .join(' ');

  const gridLines = [0, 1, 2, 3, 4].map((i) => {
    const y = padding.top + (i / 4) * innerHeight;
    const value = maxValue - (i / 4) * valueRange;
    return { y, value: value.toFixed(1) };
  });

  const tickIndices = [
    0,
    Math.floor((data.length - 1) / 4),
    Math.floor((data.length - 1) / 2),
    Math.floor(((data.length - 1) * 3) / 4),
    data.length - 1,
  ];

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-200">Avg Response Time (24h)</h3>
        <span className="text-xs font-mono text-sky-400 tabular-nums">
          Latest: {data[data.length - 1]?.value.toFixed(1)} min
        </span>
      </div>

      <div className="w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Line chart of average response time in minutes over 24 hours"
        >
          <defs>
            <linearGradient id="responseGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART_COLORS.responseTime} stopOpacity="0.45" />
              <stop offset="100%" stopColor={CHART_COLORS.responseTime} stopOpacity="0" />
            </linearGradient>
          </defs>

          <rect width={width} height={height} fill="#090f1e" rx="10" />

          {gridLines.map(({ y, value }, idx) => (
            <g key={idx}>
              <line
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke={CHART_COLORS.grid}
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={padding.left - 8}
                y={y + 3}
                textAnchor="end"
                fill={CHART_COLORS.textSecondary}
                fontSize="10"
                fontFamily="monospace"
              >
                {value}
              </text>
            </g>
          ))}

          <text
            x={14}
            y={padding.top + innerHeight / 2}
            textAnchor="middle"
            fill={CHART_COLORS.textSecondary}
            fontSize="10"
            transform={`rotate(-90, 14, ${padding.top + innerHeight / 2})`}
          >
            min
          </text>

          <path
            d={`${pathData} L ${xScale(data.length - 1).toFixed(1)} ${padding.top + innerHeight} L ${padding.left} ${padding.top + innerHeight} Z`}
            fill="url(#responseGradient)"
          />

          <path
            d={pathData}
            fill="none"
            stroke={CHART_COLORS.responseTime}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {data.map((d, i) => (
            <circle
              key={i}
              cx={xScale(i)}
              cy={yScale(d.value)}
              r={3}
              fill={CHART_COLORS.responseTime}
              stroke="#090f1e"
              strokeWidth={1.5}
            >
              <title>{`${new Date(d.timestamp).getUTCHours().toString().padStart(2, '0')}:00 UTC — ${d.value.toFixed(1)} min`}</title>
            </circle>
          ))}

          {tickIndices.map((idx) => (
            <text
              key={idx}
              x={xScale(idx)}
              y={height - 10}
              textAnchor="middle"
              fill={CHART_COLORS.textSecondary}
              fontSize="10"
              fontFamily="monospace"
            >
              {`${new Date(data[idx].timestamp).getUTCHours().toString().padStart(2, '0')}:00`}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

interface ZoneActivityChartProps {
  data: ZoneActivity[];
  className?: string;
}

export function ZoneActivityChart({ data, className = '' }: ZoneActivityChartProps) {
  const maxEmergencies = Math.max(...data.map((d) => d.emergencies), 1);

  return (
    <div className={`w-full ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-slate-200">Zone Activity Overview</h3>
        <div className="flex items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            Emergencies
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Deliveries
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Avail. Units
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {data.map((zone) => (
          <div key={zone.zone} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-3">
              <span className="font-medium text-slate-200 truncate">{zone.zone}</span>
              <div className="flex items-center gap-4 text-slate-300 font-mono tabular-nums flex-shrink-0">
                <span className="flex items-center gap-1.5" title="Active Emergencies">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  {zone.emergencies}
                </span>
                <span className="flex items-center gap-1.5" title="Active Deliveries">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  {zone.deliveries}
                </span>
                <span className="flex items-center gap-1.5" title="Available Vehicles">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {zone.availableVehicles}
                </span>
              </div>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${(zone.emergencies / maxEmergencies) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface SupplyTrendChartProps {
  data: Record<string, TimeSeriesData[]>;
  className?: string;
}

export function SupplyTrendChart({ data, className = '' }: SupplyTrendChartProps) {
  const categories = Object.keys(data);
  const colors: Record<string, string> = {
    medical: '#dc3c3d',
    food: '#f2a600',
    water: '#338ced',
    equipment: '#8b5cf6',
  };

  let globalMin = Infinity;
  let globalMax = -Infinity;
  categories.forEach((cat) => {
    data[cat].forEach((d) => {
      globalMin = Math.min(globalMin, d.value);
      globalMax = Math.max(globalMax, d.value);
    });
  });

  if (!isFinite(globalMin) || !isFinite(globalMax)) {
    globalMin = 0;
    globalMax = 100;
  }

  const width = 560;
  const height = 200;
  const padding = { top: 18, right: 18, bottom: 32, left: 48 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const valueRange = globalMax - globalMin || 1;

  const xScale = (index: number, len: number) =>
    len <= 1 ? padding.left + innerWidth / 2 : padding.left + (index / (len - 1)) * innerWidth;
  const yScale = (value: number) =>
    padding.top + innerHeight - ((value - globalMin) / valueRange) * innerHeight;

  const baseSeries = data[categories[0]] ?? [];

  return (
    <div className={`w-full ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-slate-200">Supply Stock Trends (7 Days)</h3>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {categories.map((cat) => (
            <span key={cat} className="flex items-center gap-1.5 text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: colors[cat] || CHART_COLORS.responseTime }}
              />
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </span>
          ))}
        </div>
      </div>

      <div className="w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Multi-line chart of supply stock levels over the past 7 days"
        >
          <rect width={width} height={height} fill="#090f1e" rx="10" />

          {[0, 1, 2, 3, 4].map((i) => {
            const y = padding.top + (i / 4) * innerHeight;
            const val = Math.round(globalMax - (i / 4) * valueRange);
            return (
              <g key={i}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke={CHART_COLORS.grid}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={padding.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill={CHART_COLORS.textSecondary}
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {categories.map((cat) => {
            const series = data[cat];
            const color = colors[cat] || CHART_COLORS.responseTime;
            const pathData = series
              .map(
                (d, i) =>
                  `${i === 0 ? 'M' : 'L'} ${xScale(i, series.length).toFixed(1)} ${yScale(d.value).toFixed(1)}`
              )
              .join(' ');

            return (
              <g key={cat}>
                <path
                  d={pathData}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {series.map((d, i) => (
                  <circle
                    key={i}
                    cx={xScale(i, series.length)}
                    cy={yScale(d.value)}
                    r={3}
                    fill={color}
                    stroke="#090f1e"
                    strokeWidth={1.5}
                  >
                    <title>{`${cat}: ${d.value}`}</title>
                  </circle>
                ))}
              </g>
            );
          })}

          {baseSeries.map((point, i) => (
            <text
              key={i}
              x={xScale(i, baseSeries.length)}
              y={height - 10}
              textAnchor="middle"
              fill={CHART_COLORS.textSecondary}
              fontSize="10"
              fontFamily="monospace"
            >
              {new Date(point.timestamp).toLocaleDateString('en-US', {
                weekday: 'short',
                timeZone: 'UTC',
              })}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

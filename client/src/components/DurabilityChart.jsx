import { useMemo, useState } from 'react';
import { formatDateShort, formatTime12Hour } from '../utils/formatters.js';
import { TrendUpIcon } from './Icons.jsx';

const RANGE_OPTIONS = [
  { id: '5', label: 'Last 5' },
  { id: '10', label: 'Last 10' },
  { id: 'all', label: 'All' },
];

const VIEW_OPTIONS = [
  { id: 'area', label: 'Line' },
  { id: 'bars', label: 'Bars' },
];

function formatCompactDuration(totalHours) {
  if (totalHours === null || totalHours === undefined || Number.isNaN(totalHours)) {
    return '—';
  }
  const rounded = Math.max(0, Math.round(totalHours));
  const days = Math.floor(rounded / 24);
  const hours = rounded % 24;
  if (days === 0) return `${hours}h`;
  if (hours === 0) return `${days}d`;
  return `${days}d ${hours}h`;
}

function formatAxisTick(hours) {
  if (hours <= 0) return '0h';
  if (hours >= 48) {
    const days = hours / 24;
    return Number.isInteger(days) ? `${days}d` : `${days.toFixed(1)}d`;
  }
  return `${Math.round(hours)}h`;
}

function formatFullDuration(hoursVal) {
  const totalHours = Math.max(0, Math.floor(hoursVal));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `${days}d ${hours}h`;
}

// Monotone-ish smooth cubic bezier path through SVG points
function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX.toFixed(2)} ${p0.y.toFixed(2)}, ${midX.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export default function DurabilityChart({ charges = [] }) {
  const [range, setRange] = useState('5');
  const [view, setView] = useState('area');
  const [activeId, setActiveId] = useState(null);

  const completedCharges = useMemo(
    () =>
      charges
        .filter((c) => c.durability && typeof c.durability.ms === 'number')
        .map((c) => ({
          ...c,
          totalHours: c.durability.ms / (1000 * 60 * 60),
        })),
    [charges]
  );

  const visibleCharges = useMemo(() => {
    if (range === '5') return completedCharges.slice(-5);
    if (range === '10') return completedCharges.slice(-10);
    return completedCharges;
  }, [completedCharges, range]);

  const stats = useMemo(() => {
    if (visibleCharges.length === 0) return null;
    const values = visibleCharges.map((c) => c.totalHours);
    const sum = values.reduce((acc, v) => acc + v, 0);
    return {
      avg: sum / values.length,
      max: Math.max(...values),
      min: Math.min(...values),
    };
  }, [visibleCharges]);

  const activeItem =
    visibleCharges.find((c) => c.id === activeId) || null;

  // SVG coordinate system
  const svgHeight = 250;
  const padTop = 28;
  const padBottom = 42;
  const padLeft = 46;
  const padRight = 22;
  const plotHeight = svgHeight - padTop - padBottom;

  const isDense = visibleCharges.length > 14;
  const pointSpacing = isDense ? 24 : visibleCharges.length > 7 ? 56 : 92;
  const svgWidth = Math.max(
    520,
    padLeft + padRight + Math.max(1, visibleCharges.length - 1) * pointSpacing + (isDense ? 16 : 64)
  );
  const plotWidth = svgWidth - padLeft - padRight;

  const rawMax = stats ? stats.max : 1;
  const yMax = Math.max(1, rawMax * 1.18);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yMax);

  const points = useMemo(() => {
    const n = visibleCharges.length;
    return visibleCharges.map((c, idx) => {
      const x =
        n === 1
          ? padLeft + plotWidth / 2
          : padLeft +
            (view === 'bars'
              ? ((idx + 0.5) / n) * plotWidth
              : (idx / (n - 1)) * plotWidth);
      const y = padTop + plotHeight - (c.totalHours / yMax) * plotHeight;
      return { x, y, charge: c };
    });
  }, [visibleCharges, plotWidth, plotHeight, yMax, view]);

  const avgY = stats
    ? padTop + plotHeight - (stats.avg / yMax) * plotHeight
    : 0;

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${(
          padTop + plotHeight
        ).toFixed(2)} L ${points[0].x.toFixed(2)} ${(
          padTop + plotHeight
        ).toFixed(2)} Z`
      : '';

  const barWidth =
    visibleCharges.length > 0
      ? Math.min(44, Math.max(6, (plotWidth / visibleCharges.length) * 0.56))
      : 20;

  const labelStep =
    visibleCharges.length > 35
      ? 5
      : visibleCharges.length > 20
        ? 3
        : visibleCharges.length > 12
          ? 2
          : 1;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/60">
      {/* Header + Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-sm shadow-indigo-200">
            <TrendUpIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight text-slate-900">
              Durability Trend
            </h3>
            <p className="text-xs text-slate-500">
              {completedCharges.length === 0
                ? 'Log at least 2 charges to plot durability'
                : `${visibleCharges.length} of ${completedCharges.length} completed ${
                    completedCharges.length === 1 ? 'cycle' : 'cycles'
                  }`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Toggle */}
          <div
            className="inline-flex rounded-xl bg-slate-100 p-0.5 ring-1 ring-slate-200/70"
            role="group"
            aria-label="Chart style"
          >
            {VIEW_OPTIONS.map((opt) => {
              const selected = view === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setView(opt.id)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold leading-none transition ${
                    selected
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Range Toggle */}
          <div
            className="inline-flex flex-1 rounded-xl bg-slate-100 p-0.5 ring-1 ring-slate-200/70 sm:flex-none"
            role="tablist"
            aria-label="Chart record range"
          >
            {RANGE_OPTIONS.map((opt) => {
              const selected = range === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setRange(opt.id);
                    setActiveId(null);
                  }}
                  className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold leading-none transition sm:flex-none ${
                    selected
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {visibleCharges.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-400">
            <TrendUpIcon className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-700">
            Not enough data yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Durability is calculated between consecutive charge entries. Add one more charge to plot the chart.
          </p>
        </div>
      ) : (
        <div className="p-4 sm:p-6">
          {/* Refined Summary Row */}
          <div className="mb-4 grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">
                  Average
                </span>
              </div>
              <p className="mt-1 text-sm font-bold tabular-nums text-slate-900 sm:text-base">
                {formatFullDuration(stats.avg)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">
                  Longest
                </span>
              </div>
              <p className="mt-1 text-sm font-bold tabular-nums text-slate-900 sm:text-base">
                {formatFullDuration(stats.max)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-400" />
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">
                  Shortest
                </span>
              </div>
              <p className="mt-1 text-sm font-bold tabular-nums text-slate-900 sm:text-base">
                {formatFullDuration(stats.min)}
              </p>
            </div>
          </div>

          {/* Clean Legend + Active Inspector Bar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-500">
              {view === 'bars' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-t from-emerald-500 to-teal-400" />
                    <span>Above avg</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-t from-indigo-500 to-sky-400" />
                    <span>Below avg</span>
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-4 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500" />
                  <span>Durability</span>
                </span>
              )}
              {stats && visibleCharges.length > 1 && (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <span className="inline-block w-4 border-t-2 border-dashed border-emerald-500" />
                  <span>Avg {formatCompactDuration(stats.avg)}</span>
                </span>
              )}
            </div>

            {activeItem ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-medium text-white shadow-sm">
                <span className="tabular-nums text-slate-300">
                  #{activeItem.srNo} · {formatDateShort(activeItem.date)} ·{' '}
                  {formatTime12Hour(activeItem.time)}
                </span>
                <span className="font-bold text-sky-300">
                  {activeItem.durability.label}
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-slate-400">
                Hover or tap a point for details
              </span>
            )}
          </div>

          {/* Crisp SVG Chart */}
          <div className="overflow-x-auto pb-1">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="block h-[240px] w-full sm:h-[260px]"
              style={{
                minWidth:
                  visibleCharges.length > 12 ? `${svgWidth}px` : '100%',
              }}
              role="img"
              aria-label="Battery durability chart"
            >
              <defs>
                <linearGradient id="voltoraLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0ea5e9" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
                <linearGradient id="voltoraAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.22" />
                  <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.09" />
                  <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="voltoraBarAbove" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14b8a6" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <linearGradient id="voltoraBarBelow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Y-axis Labels */}
              {ticks.map((tick, idx) => {
                const y = padTop + plotHeight - (tick / yMax) * plotHeight;
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      x2={svgWidth - padRight}
                      y1={y}
                      y2={y}
                      stroke={idx === 0 ? '#cbd5e1' : '#e2e8f0'}
                      strokeWidth={idx === 0 ? 1.2 : 1}
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[11px] font-medium tabular-nums"
                    >
                      {formatAxisTick(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Series: Smooth Area + Line OR Styled Bars */}
              {view === 'area' ? (
                <>
                  {areaPath && (
                    <path d={areaPath} fill="url(#voltoraAreaGrad)" />
                  )}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="url(#voltoraLineGrad)"
                      strokeWidth={2.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </>
              ) : (
                points.map(({ x, y, charge }) => {
                  const h = Math.max(2, padTop + plotHeight - y);
                  const isAbove = stats && charge.totalHours >= stats.avg;
                  const isActive = activeId === charge.id;
                  const dimmed = activeId !== null && !isActive;
                  return (
                    <rect
                      key={`bar-${charge.id}`}
                      x={x - barWidth / 2}
                      y={padTop + plotHeight - h}
                      width={barWidth}
                      height={h}
                      rx={Math.min(7, barWidth / 2)}
                      fill={
                        isAbove
                          ? 'url(#voltoraBarAbove)'
                          : 'url(#voltoraBarBelow)'
                      }
                      opacity={dimmed ? 0.35 : 1}
                      className="transition-opacity duration-150"
                    />
                  );
                })
              )}

              {/* Active crosshair guide */}
              {activeItem &&
                points
                  .filter((p) => p.charge.id === activeItem.id)
                  .map(({ x }) => (
                    <line
                      key="crosshair"
                      x1={x}
                      x2={x}
                      y1={padTop}
                      y2={padTop + plotHeight}
                      stroke="#94a3b8"
                      strokeWidth={1}
                      strokeDasharray="3 3"
                    />
                  ))}

              {/* Average dashed line ON TOP of bars/area */}
              {stats && visibleCharges.length > 1 && (
                <g className="pointer-events-none">
                  <line
                    x1={padLeft}
                    x2={svgWidth - padRight}
                    y1={avgY}
                    y2={avgY}
                    stroke="#10b981"
                    strokeWidth={1.75}
                    strokeDasharray="6 4"
                  />
                  {/* Upward pill label with opaque fill */}
                  <rect
                    x={svgWidth - padRight - 72}
                    y={Math.max(4, avgY - 22)}
                    width={72}
                    height={18}
                    rx={9}
                    fill="#ecfdf5"
                    stroke="#10b981"
                    strokeWidth={1}
                  />
                  <text
                    x={svgWidth - padRight - 36}
                    y={Math.max(16, avgY - 10)}
                    textAnchor="middle"
                    className="fill-emerald-700 text-[10px] font-bold tabular-nums"
                  >
                    Avg {formatCompactDuration(stats.avg)}
                  </text>
                </g>
              )}

              {/* Dots + Value labels + Hit targets */}
              {points.map(({ x, y, charge }, idx) => {
                const isActive = activeId === charge.id;
                const isAbove = stats && charge.totalHours >= stats.avg;
                const showXLabel =
                  labelStep === 1 ||
                  charge.srNo === 1 ||
                  charge.srNo % labelStep === 0 ||
                  idx === points.length - 1;
                const showValueLabel = !isDense || isActive;

                return (
                  <g
                    key={`pt-${charge.id}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveId(charge.id)}
                    onMouseLeave={() => setActiveId(null)}
                    onClick={() =>
                      setActiveId((prev) =>
                        prev === charge.id ? null : charge.id
                      )
                    }
                  >
                    {/* Wide invisible hit column for easy mobile tap */}
                    <rect
                      x={x - Math.max(12, pointSpacing / 2)}
                      y={padTop}
                      width={Math.max(24, pointSpacing)}
                      height={plotHeight + 28}
                      fill="transparent"
                    />

                    {/* Line chart dot markers */}
                    {view === 'area' && (
                      <>
                        {isActive && (
                          <circle
                            cx={x}
                            cy={y}
                            r={9}
                            fill={isAbove ? '#10b981' : '#6366f1'}
                            opacity={0.18}
                          />
                        )}
                        <circle
                          cx={x}
                          cy={y}
                          r={isActive ? 5.5 : isDense ? 2.8 : 4.2}
                          fill="#ffffff"
                          stroke={isAbove ? '#10b981' : '#4f46e5'}
                          strokeWidth={isActive ? 2.5 : 2}
                        />
                      </>
                    )}

                    {/* Value label above point/bar */}
                    {showValueLabel && (
                      <text
                        x={x}
                        y={Math.max(14, y - (view === 'area' ? 11 : 7))}
                        textAnchor="middle"
                        className={`text-[10px] font-semibold tabular-nums ${
                          isActive ? 'fill-slate-900' : 'fill-slate-500'
                        }`}
                      >
                        {formatCompactDuration(charge.totalHours)}
                      </text>
                    )}

                    {/* X-axis label */}
                    {showXLabel && (
                      <g>
                        <text
                          x={x}
                          y={padTop + plotHeight + 17}
                          textAnchor="middle"
                          className={`text-[10px] font-semibold tabular-nums ${
                            isActive ? 'fill-indigo-700' : 'fill-slate-600'
                          }`}
                        >
                          #{charge.srNo}
                        </text>
                        {!isDense && (
                          <text
                            x={x}
                            y={padTop + plotHeight + 30}
                            textAnchor="middle"
                            className="fill-slate-400 text-[9.5px] tabular-nums"
                          >
                            {formatDateShort(charge.date).slice(0, 5)}
                          </text>
                        )}
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
}

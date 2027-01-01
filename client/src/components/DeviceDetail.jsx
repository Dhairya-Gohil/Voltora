import { useRef, useState } from 'react';
import { getDeviceTypeMeta } from '../utils/deviceTypes.js';
import { exportDevicePdf } from '../utils/exportPdf.js';
import {
  formatDateLong,
  formatDateShort,
  formatTime12Hour,
  getCurrentTimeInput,
  getTodayDateInput,
} from '../utils/formatters.js';
import {
  ArrowLeftIcon,
  BatteryIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  DownloadIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
  ZapIcon,
} from './Icons.jsx';
import DurabilityChart from './DurabilityChart.jsx';

const emptyChargeForm = () => ({
  date: getTodayDateInput(),
  time: getCurrentTimeInput(),
  battery: '',
  caseBattery: '',
  leftBattery: '',
  rightBattery: '',
});

function BatteryBadge({ value }) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-slate-300">—</span>;
  }

  let tone = 'bg-emerald-50 text-emerald-700 ring-emerald-200/80';
  if (value <= 20) {
    tone = 'bg-rose-50 text-rose-700 ring-rose-200/80';
  } else if (value <= 50) {
    tone = 'bg-amber-50 text-amber-700 ring-amber-200/80';
  }

  return (
    <span
      className={`inline-flex min-w-[2.75rem] items-center justify-center rounded-lg px-2 py-1 text-xs font-semibold leading-none tabular-nums ring-1 ${tone}`}
    >
      {value}%
    </span>
  );
}

export default function DeviceDetail({
  device,
  onBack,
  onEditDevice,
  onDeleteDevice,
  onAddCharge,
  onUpdateCharge,
  onDeleteCharge,
}) {
  const [form, setForm] = useState(emptyChargeForm);
  const [editingChargeId, setEditingChargeId] = useState(null);
  const [confirmDeleteChargeId, setConfirmDeleteChargeId] = useState(null);
  const [confirmDeleteDevice, setConfirmDeleteDevice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const formSectionRef = useRef(null);

  const typeMeta = getDeviceTypeMeta(device.type);
  const DeviceTypeIcon = typeMeta.icon;
  const isBuds = typeMeta.multiBattery;

  const lastCharge =
    device.charges.length > 0
      ? device.charges[device.charges.length - 1]
      : null;

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function startEditCharge(charge) {
    setEditingChargeId(charge.id);
    setForm({
      date: charge.date,
      time: charge.time,
      battery: charge.battery ?? '',
      caseBattery: charge.caseBattery ?? '',
      leftBattery: charge.leftBattery ?? '',
      rightBattery: charge.rightBattery ?? '',
    });
    setError('');
    requestAnimationFrame(() => {
      formSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }

  function cancelEdit() {
    setEditingChargeId(null);
    setForm(emptyChargeForm());
    setError('');
  }

  function isValidPercent(val) {
    if (val === '' || val === null || val === undefined) return false;
    const num = Number(val);
    return !Number.isNaN(num) && num >= 0 && num <= 100;
  }

  const missingFields = [];
  if (!form.date) missingFields.push('Date');
  if (!form.time) missingFields.push('Time');
  if (isBuds) {
    if (!isValidPercent(form.caseBattery)) missingFields.push('C %');
    if (!isValidPercent(form.leftBattery)) missingFields.push('L %');
    if (!isValidPercent(form.rightBattery)) missingFields.push('R %');
  } else if (!isValidPercent(form.battery)) {
    missingFields.push('Battery %');
  }

  const isFormComplete = missingFields.length === 0;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isFormComplete) {
      setError(`Please fill all fields. Missing or invalid: ${missingFields.join(', ')}.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = isBuds
        ? {
            date: form.date,
            time: form.time,
            caseBattery: Number(form.caseBattery),
            leftBattery: Number(form.leftBattery),
            rightBattery: Number(form.rightBattery),
          }
        : {
            date: form.date,
            time: form.time,
            battery: Number(form.battery),
          };

      if (editingChargeId !== null) {
        await onUpdateCharge(device.id, editingChargeId, payload);
        setEditingChargeId(null);
      } else {
        await onAddCharge(device.id, payload);
      }
      setForm(emptyChargeForm());
    } catch (err) {
      setError(err.message || 'Could not save charge entry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onBack}
          title="All Devices"
          aria-label="Back to All Devices"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:text-slate-900 hover:shadow active:scale-[0.96]"
        >
          <ArrowLeftIcon className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => exportDevicePdf(device)}
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 text-xs font-semibold leading-none text-emerald-700 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-100 hover:shadow active:scale-[0.98] sm:gap-2 sm:px-4 sm:text-sm"
          >
            <DownloadIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Download PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>

          <button
            type="button"
            onClick={() => onEditDevice(device)}
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-200 bg-sky-50/80 px-3 text-xs font-semibold leading-none text-sky-700 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-100 hover:shadow active:scale-[0.98] sm:gap-2 sm:px-4 sm:text-sm"
          >
            <EditIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Edit Settings</span>
            <span className="sm:hidden">Edit</span>
          </button>

          {confirmDeleteDevice ? (
            <div className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteDevice(false);
                  onDeleteDevice(device);
                }}
                className="inline-flex h-7 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-rose-500 px-2.5 text-xs font-semibold leading-none text-white shadow-sm transition hover:bg-rose-600 active:scale-[0.98] sm:gap-1.5 sm:px-3"
              >
                <CheckIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Confirm Delete</span>
                <span className="sm:hidden">Confirm</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteDevice(false)}
                className="inline-flex h-7 items-center justify-center whitespace-nowrap rounded-lg bg-white px-2.5 text-xs font-semibold leading-none text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-[0.98]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteDevice(true)}
              className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50/80 px-3 text-xs font-semibold leading-none text-rose-700 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:bg-rose-100 hover:shadow active:scale-[0.98] sm:gap-2 sm:px-4 sm:text-sm"
            >
              <TrashIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Delete Device</span>
              <span className="sm:hidden">Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Glassmorphic Hero Profile + KPI Strip */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-lg shadow-slate-200/40 backdrop-blur-xl">
        {/* Per-type soft pastel top bar */}
        <div
          className={`h-1.5 w-full bg-gradient-to-r ${typeMeta.accentBarClass}`}
        />

        <div
          className={`flex flex-col items-center gap-4 border-b border-slate-100 bg-gradient-to-br px-4 py-5 sm:flex-row sm:items-center sm:gap-5 sm:px-8 sm:py-7 ${typeMeta.heroBgClass}`}
        >
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-md shadow-slate-200/50 sm:h-24 sm:w-24">
            {device.image ? (
              <img
                src={device.image}
                alt={device.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className={`flex h-full w-full items-center justify-center bg-gradient-to-br ring-1 ring-inset ${typeMeta.iconBgClass}`}
              >
                <DeviceTypeIcon className="h-11 w-11" />
              </div>
            )}
          </div>

          <div className="text-center sm:text-left">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none ring-1 ${typeMeta.badgeClass}`}
            >
              <DeviceTypeIcon className="h-3.5 w-3.5" />
              <span>{typeMeta.label}</span>
            </span>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {device.name}
            </h2>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-slate-600">
              <CalendarIcon className="h-4 w-4 text-slate-400" />
              <span>
                Purchase Date:{' '}
                <span className="font-semibold text-slate-800">
                  {formatDateLong(device.purchaseDate)}
                </span>
              </span>
            </p>
          </div>
        </div>

        {/* 3 Elevated KPI Stat Cards */}
        <div className="grid divide-y divide-slate-100 bg-white/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3.5 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-teal-50 text-emerald-600 ring-1 ring-emerald-200/70">
              <ZapIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Avg Single Charge
              </p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {device.averageDurability ? device.averageDurability.label : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-100 to-sky-50 text-indigo-600 ring-1 ring-indigo-200/70">
              <BatteryIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Charge Logs
              </p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {device.chargeCount}{' '}
                <span className="text-sm font-medium text-slate-500">
                  {device.chargeCount === 1 ? 'cycle' : 'cycles'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-100 to-cyan-50 text-sky-600 ring-1 ring-sky-200/70">
              <ClockIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Last Charge Logged
              </p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {lastCharge
                  ? `${formatDateShort(lastCharge.date)} · ${formatTime12Hour(lastCharge.time)}`
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Glassmorphic Add / Edit Charge Entry Card */}
      <section
        ref={formSectionRef}
        className="scroll-mt-20 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md shadow-slate-200/35 backdrop-blur-xl sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl border bg-gradient-to-br shadow-sm ${
                editingChargeId !== null
                  ? 'border-amber-200 from-amber-50 to-orange-50 text-amber-600'
                  : 'border-sky-200 from-sky-50 to-indigo-50 text-sky-600'
              }`}
            >
              {editingChargeId !== null ? (
                <EditIcon className="h-4 w-4" />
              ) : (
                <PlusIcon className="h-4 w-4" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {editingChargeId !== null ? 'Edit Charge Entry' : 'Log New Charge'}
              </h3>
              <p className="text-xs text-slate-500">
                Durability is auto-calculated between consecutive entries
              </p>
            </div>
          </div>
          {editingChargeId !== null && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold leading-none text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]"
            >
              <CloseIcon className="h-3.5 w-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className={`grid grid-cols-2 items-start gap-3 ${
            isBuds ? 'sm:grid-cols-6' : 'sm:grid-cols-4'
          }`}
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Date <span className="text-rose-400">*</span>
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => updateField('date', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-base text-slate-900 transition focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/50 sm:px-3 sm:text-sm"
              required
            />
            <button
              type="button"
              onClick={() => updateField('date', getTodayDateInput())}
              className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-indigo-200/90 bg-indigo-50/80 px-2 text-xs font-semibold leading-none text-indigo-700 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-100 hover:shadow active:scale-[0.97] sm:gap-1.5 sm:px-2.5"
            >
              <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Current Date</span>
              <span className="sm:hidden">Today</span>
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Time <span className="text-rose-400">*</span>
            </label>
            <input
              type="time"
              value={form.time}
              onChange={(e) => updateField('time', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-base text-slate-900 transition focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/50 sm:px-3 sm:text-sm"
              required
            />
            <button
              type="button"
              onClick={() => updateField('time', getCurrentTimeInput())}
              className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-sky-200/90 bg-sky-50/80 px-2 text-xs font-semibold leading-none text-sky-700 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-100 hover:shadow active:scale-[0.97] sm:gap-1.5 sm:px-2.5"
            >
              <ClockIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Current Time</span>
              <span className="sm:hidden">Now</span>
            </button>
          </div>

          {isBuds ? (
            <div className="col-span-2 grid grid-cols-3 gap-2.5 sm:contents">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  C % <span className="hidden font-normal text-slate-400 sm:inline">(Case)</span>{' '}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="100"
                  placeholder="0–100"
                  value={form.caseBattery}
                  onChange={(e) => updateField('caseBattery', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-base text-slate-900 placeholder-slate-400 transition focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/50 sm:px-3 sm:text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  L % <span className="hidden font-normal text-slate-400 sm:inline">(Left)</span>{' '}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="100"
                  placeholder="0–100"
                  value={form.leftBattery}
                  onChange={(e) => updateField('leftBattery', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-base text-slate-900 placeholder-slate-400 transition focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/50 sm:px-3 sm:text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  R % <span className="hidden font-normal text-slate-400 sm:inline">(Right)</span>{' '}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="100"
                  placeholder="0–100"
                  value={form.rightBattery}
                  onChange={(e) => updateField('rightBattery', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-base text-slate-900 placeholder-slate-400 transition focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/50 sm:px-3 sm:text-sm"
                  required
                />
              </div>
            </div>
          ) : (
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-600">
                Battery % <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max="100"
                placeholder="0–100"
                value={form.battery}
                onChange={(e) => updateField('battery', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 py-2 text-base text-slate-900 placeholder-slate-400 transition focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-200/50 sm:text-sm"
                required
              />
            </div>
          )}

          <div className="col-span-2 sm:col-span-1 sm:pt-5">
            <button
              type="submit"
              disabled={submitting || !isFormComplete}
              title={
                !isFormComplete
                  ? `Fill required fields: ${missingFields.join(', ')}`
                  : undefined
              }
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-3 text-sm font-semibold leading-none text-white shadow-md shadow-sky-300/45 transition hover:-translate-y-0.5 hover:from-sky-400 hover:to-indigo-400 hover:shadow-lg hover:shadow-sky-300/60 active:scale-[0.98] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none sm:h-[38px]"
            >
              {editingChargeId !== null ? (
                <CheckIcon className="h-4 w-4" />
              ) : (
                <PlusIcon className="h-4 w-4" />
              )}
              <span>
                {submitting
                  ? 'Saving...'
                  : editingChargeId !== null
                    ? 'Update'
                    : 'Add Entry'}
              </span>
            </button>
          </div>
        </form>

        {!isFormComplete && !error && (
          <p className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg bg-amber-50/80 px-3 py-1.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200/70">
            <span>
              All fields are required. Still needed:{' '}
              <span className="font-semibold">{missingFields.join(', ')}</span>
            </span>
          </p>
        )}

        {error && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}
      </section>

      {/* Glassmorphic Charge Log Grouped Table */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-md shadow-slate-200/35 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Charge History &amp; Durability Log
            </h3>
          </div>
          <span className="inline-flex h-6 items-center rounded-full bg-white px-3 text-xs font-semibold leading-none text-slate-600 ring-1 ring-slate-200/80">
            {device.chargeCount} {device.chargeCount === 1 ? 'row' : 'rows'}
          </span>
        </div>

        {device.charges.length > 0 && (
          <p className="border-b border-slate-100 bg-slate-50/40 px-4 py-1.5 text-[11px] font-medium text-slate-400 sm:hidden">
            Swipe sideways on the table to see all columns
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-center text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <th rowSpan={2} className="border-b border-r border-slate-200/80 px-3 py-3">
                  Sr. No.
                </th>
                <th
                  colSpan={2}
                  className="border-b border-r border-slate-200/80 bg-indigo-50/70 px-3 py-2 text-indigo-800"
                >
                  Charge details
                </th>
                {isBuds ? (
                  <th
                    colSpan={3}
                    className="border-b border-r border-slate-200/80 bg-sky-50/80 px-3 py-2 text-sky-800"
                  >
                    Battery %
                  </th>
                ) : (
                  <th
                    rowSpan={2}
                    className="border-b border-r border-slate-200/80 bg-sky-50/80 px-3 py-3 text-sky-800"
                  >
                    Battery %
                  </th>
                )}
                <th rowSpan={2} className="border-b border-r border-slate-200/80 px-3 py-3">
                  Durability
                </th>
                <th rowSpan={2} className="border-b border-slate-200/80 px-3 py-3 print:hidden">
                  Actions
                </th>
              </tr>
              <tr className="bg-slate-50/60 text-xs font-semibold text-slate-600">
                <th className="border-b border-r border-slate-200/80 px-3 py-2">Date</th>
                <th className="border-b border-r border-slate-200/80 px-3 py-2">Time</th>
                {isBuds && (
                  <>
                    <th className="border-b border-r border-slate-200/80 px-3 py-2">C</th>
                    <th className="border-b border-r border-slate-200/80 px-3 py-2">L</th>
                    <th className="border-b border-r border-slate-200/80 px-3 py-2">R</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {device.charges.length === 0 ? (
                <tr>
                  <td colSpan={isBuds ? 8 : 6} className="px-6 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-400">
                      <BatteryIcon className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No charge entries yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Use the &ldquo;Log New Charge&rdquo; form above to add your first entry.
                    </p>
                  </td>
                </tr>
              ) : (
                device.charges.map((charge, idx) => (
                  <tr
                    key={charge.id}
                    className={`transition hover:bg-sky-50/45 ${
                      idx % 2 === 1 ? 'bg-slate-50/35' : 'bg-white'
                    }`}
                  >
                    <td className="border-r border-slate-100 px-3 py-3 font-semibold tabular-nums text-slate-600">
                      {charge.srNo}
                    </td>
                    <td className="border-r border-slate-100 px-3 py-3 font-medium tabular-nums text-slate-800">
                      {formatDateShort(charge.date)}
                    </td>
                    <td className="border-r border-slate-100 px-3 py-3 tabular-nums text-slate-600 whitespace-nowrap">
                      {formatTime12Hour(charge.time)}
                    </td>
                    {isBuds ? (
                      <>
                        <td className="border-r border-slate-100 px-3 py-3">
                          <BatteryBadge value={charge.caseBattery} />
                        </td>
                        <td className="border-r border-slate-100 px-3 py-3">
                          <BatteryBadge value={charge.leftBattery} />
                        </td>
                        <td className="border-r border-slate-100 px-3 py-3">
                          <BatteryBadge value={charge.rightBattery} />
                        </td>
                      </>
                    ) : (
                      <td className="border-r border-slate-100 px-3 py-3">
                        <BatteryBadge value={charge.battery} />
                      </td>
                    )}
                    <td className="border-r border-slate-100 px-3 py-3">
                      {charge.durability ? (
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-2xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold leading-tight text-indigo-700 ring-1 ring-indigo-200/70 sm:gap-1 sm:rounded-full sm:py-1 sm:leading-none">
                          <ZapIcon className="h-3 w-3 shrink-0" />
                          <span className="flex flex-col text-left sm:flex-row sm:items-center sm:gap-1">
                            <span>{charge.durability.days} Days</span>
                            <span>{charge.durability.hours} Hours</span>
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium leading-none text-slate-400">
                          Pending next charge
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 print:hidden">
                      {confirmDeleteChargeId === charge.id ? (
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteChargeId(null);
                              onDeleteCharge(device.id, charge.id);
                            }}
                            className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-rose-500 px-2.5 text-xs font-semibold leading-none text-white shadow-sm transition hover:bg-rose-600 active:scale-[0.97]"
                          >
                            <CheckIcon className="h-3.5 w-3.5" />
                            <span>Confirm</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteChargeId(null)}
                            className="inline-flex h-8 items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold leading-none text-slate-600 shadow-sm transition hover:bg-slate-50 active:scale-[0.97]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteChargeId(null);
                              startEditCharge(charge);
                            }}
                            className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-semibold leading-none text-sky-700 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-100 hover:shadow active:scale-[0.97]"
                            title="Edit entry"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteChargeId(charge.id)}
                            className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50/80 px-2.5 text-xs font-semibold leading-none text-rose-700 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:bg-rose-100 hover:shadow active:scale-[0.97]"
                            title="Delete entry"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Durability Trend Chart */}
      <DurabilityChart charges={device.charges} />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { DEVICE_TYPES, getDeviceTypeMeta } from '../utils/deviceTypes.js';
import { getTodayDateInput } from '../utils/formatters.js';
import { CloseIcon, UploadIcon } from './Icons.jsx';

export default function DeviceModal({
  isOpen,
  initialDevice,
  onClose,
  onSave,
}) {
  const [type, setType] = useState('buds');
  const [name, setName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(getTodayDateInput());
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEditing = Boolean(initialDevice);
  const activeType = getDeviceTypeMeta(type);
  const ActiveIcon = activeType.icon;

  useEffect(() => {
    if (isOpen) {
      setType(initialDevice?.type || 'buds');
      setName(initialDevice?.name || '');
      setPurchaseDate(initialDevice?.purchaseDate || getTodayDateInput());
      setImage(initialDevice?.image || '');
      setError('');
    }
  }, [isOpen, initialDevice]);

  if (!isOpen) return null;

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Image size must be under 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImage(typeof reader.result === 'string' ? reader.result : '');
      setError('');
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter the device name.');
      return;
    }
    if (!purchaseDate) {
      setError('Please choose a purchase date.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        type,
        name: trimmedName,
        purchaseDate,
        image: image.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save device.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-6 shadow-2xl shadow-slate-900/10 sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <ActiveIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 id="device-modal-title" className="text-base font-semibold text-slate-900">
                {isEditing ? 'Edit Device Settings' : 'Add New Device'}
              </h2>
              <p className="text-xs text-slate-500">
                Track Buds, Watch, Neckband, Headphones &amp; more
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Device Type Selector */}
          <div>
            <p className="block text-xs font-semibold text-slate-700">
              Device Type
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {DEVICE_TYPES.map((option) => {
                const Icon = option.icon;
                const selected = type === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setType(option.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold leading-none transition active:scale-[0.97] ${
                      selected
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-700 shadow-sm ring-2 ring-indigo-500/15'
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {activeType.multiBattery
                ? 'Tracks separate Case (C), Left (L), and Right (R) battery %.'
                : 'Tracks single Battery % level per charge cycle.'}
            </p>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:gap-4 sm:p-3.5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:h-20 sm:w-20">
              {image ? (
                <img
                  src={image}
                  alt={name || 'Device preview'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${activeType.iconBgClass}`}
                >
                  <ActiveIcon className="h-9 w-9" />
                </div>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-xs font-medium text-slate-700">
                Device Photo <span className="font-normal text-slate-400">(optional)</span>
              </p>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Leave empty to use the default {activeType.label} icon.
              </p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium leading-none text-slate-700 shadow-sm transition hover:bg-slate-50">
                  <UploadIcon className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {image && (
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    Use Default Icon
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="device-name" className="block text-xs font-semibold text-slate-700">
              Device Name
            </label>
            <input
              id="device-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={activeType.placeholder}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder-slate-400 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="purchase-date" className="block text-xs font-semibold text-slate-700">
              Purchase Date
            </label>
            <input
              id="purchase-date"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="device-image-url" className="block text-xs font-semibold text-slate-700">
              Image URL <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="device-image-url"
              type="url"
              value={image.startsWith('data:') ? '' : image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://example.com/device.png"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder-slate-400 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:flex sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-5 text-sm font-semibold leading-none text-white shadow-md shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:from-indigo-500 hover:to-sky-500 hover:shadow-lg active:scale-[0.98] disabled:opacity-50"
            >
              <span>{saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Device'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

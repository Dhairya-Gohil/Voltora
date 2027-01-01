import { useEffect, useState } from 'react';
import { CheckIcon, CloseIcon, MailIcon, ShieldCheckIcon } from './Icons.jsx';

const DEV_EMAIL = 'whitedvl404@gmail.com';
const DEV_PHONE = '+91 78598 989422';

function CopyIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function PhoneIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function SmartphoneIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

export default function AboutModal({ isOpen, onClose }) {
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) setCopiedField(null);
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleCopy(field, value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1800);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedField(field);
        setTimeout(() => {
          setCopiedField((prev) => (prev === field ? null : prev));
        }, 1800);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200/80 bg-white p-5 pb-6 shadow-2xl shadow-slate-900/15 sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button in top-right */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close about dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200/80 hover:text-slate-800 active:scale-[0.95]"
        >
          <CloseIcon className="h-4 w-4" />
        </button>

        {/* Centered big VOLTORA logo + name */}
        <div className="flex flex-col items-center pt-2 text-center">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl border border-sky-200/80 bg-white shadow-lg shadow-sky-200/50 ring-4 ring-sky-50 sm:h-24 sm:w-24">
            <img
              src="/VOLTORA.png"
              alt="VOLTORA logo"
              className="h-full w-full object-cover"
            />
          </div>
          <h2
            id="about-modal-title"
            className="mt-3.5 text-2xl font-extrabold leading-tight tracking-tight text-slate-900"
          >
            VOLTORA
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Device Battery &amp; Durability Tracker
          </p>
        </div>

        {/* Developer Card */}
        <div className="mt-5 rounded-2xl border border-sky-200/70 bg-gradient-to-br from-sky-50/80 via-white to-indigo-50/70 p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0">
              <img
                src="/WD_Elite.png"
                alt="White Devil logo"
                className="h-full w-full rounded-2xl bg-black object-cover shadow-md ring-1 ring-slate-200/80"
              />
              <span
                title="Verified Developer"
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm ring-2 ring-white"
              >
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold leading-snug text-slate-900">
                Dhairya Gohil
              </h3>
              <span className="mt-1 inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold leading-none text-sky-700 ring-1 ring-sky-200/80">
                White Devil
              </span>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Developer &amp; Designer
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
            Creator of <span className="font-bold text-slate-800">VOLTORA</span>{' '}
            — a private device battery &amp; durability tracker for Buds, Watch,
            Neckband, Headphones, and more, with auto-calculated durability logs,
            interactive trend charts, and instant PDF exports.
          </p>
        </div>

        {/* Developer Contact */}
        <div className="mt-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Developer Contact
          </p>

          <div className="mt-2.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100/80 text-sky-600">
                  <MailIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Email Address
                  </p>
                  <p className="truncate text-xs font-semibold text-slate-800 sm:text-sm">
                    {DEV_EMAIL}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('email', DEV_EMAIL)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold leading-none transition active:scale-[0.97] ${
                  copiedField === 'email'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {copiedField === 'email' ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-600">
                  <PhoneIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Phone / Mobile
                  </p>
                  <p className="truncate text-xs font-semibold tabular-nums text-slate-800 sm:text-sm">
                    {DEV_PHONE}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('phone', DEV_PHONE)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold leading-none transition active:scale-[0.97] ${
                  copiedField === 'phone'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {copiedField === 'phone' ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Highlights */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/45 px-3 py-2.5">
            <ShieldCheckIcon className="h-5 w-5 shrink-0 text-emerald-500" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-800">
                100% Private
              </p>
              <p className="truncate text-[10px] text-slate-500">
                Personal device logs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/45 px-3 py-2.5">
            <SmartphoneIcon className="h-5 w-5 shrink-0 text-indigo-500" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-800">
                Mobile Ready
              </p>
              <p className="truncate text-[10px] text-slate-500">
                Responsive design
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-xs font-medium text-slate-400">
            VOLTORA • v1.0.0
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-6 text-sm font-semibold leading-none text-white shadow-md shadow-sky-300/45 transition hover:-translate-y-0.5 hover:from-sky-400 hover:to-indigo-400 active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

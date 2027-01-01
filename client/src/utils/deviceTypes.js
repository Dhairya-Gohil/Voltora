import {
  BudsIcon,
  DeviceIcon,
  HeadphonesIcon,
  NeckbandIcon,
  SpeakerIcon,
  WatchIcon,
} from '../components/Icons.jsx';

export const DEVICE_TYPES = [
  {
    id: 'buds',
    label: 'Buds',
    placeholder: 'e.g. OnePlus Nord Buds 3',
    multiBattery: true,
    icon: BudsIcon,
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
    iconBgClass: 'from-indigo-100/90 to-sky-50 text-indigo-600 ring-indigo-200/60',
    accentBarClass: 'from-indigo-300 via-blue-300 to-sky-200',
    heroBgClass: 'from-indigo-50/80 via-white to-sky-50/70',
    cardBorderClass: 'border-indigo-100/90 hover:border-indigo-300/80',
    openBtnClass:
      'border-indigo-200 bg-indigo-50 text-indigo-700 group-hover:border-indigo-500 group-hover:bg-indigo-500 group-hover:text-white',
  },
  {
    id: 'watch',
    label: 'Watch',
    placeholder: 'e.g. Apple Watch Series 10',
    multiBattery: false,
    icon: WatchIcon,
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    iconBgClass: 'from-emerald-100/90 to-teal-50 text-emerald-600 ring-emerald-200/60',
    accentBarClass: 'from-emerald-300 via-teal-300 to-cyan-200',
    heroBgClass: 'from-emerald-50/80 via-white to-teal-50/70',
    cardBorderClass: 'border-emerald-100/90 hover:border-emerald-300/80',
    openBtnClass:
      'border-emerald-200 bg-emerald-50 text-emerald-700 group-hover:border-emerald-500 group-hover:bg-emerald-500 group-hover:text-white',
  },
  {
    id: 'neckband',
    label: 'Neckband',
    placeholder: 'e.g. OnePlus Bullets Wireless Z2',
    multiBattery: false,
    icon: NeckbandIcon,
    badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200/80',
    iconBgClass: 'from-sky-100/90 to-cyan-50 text-sky-600 ring-sky-200/60',
    accentBarClass: 'from-sky-300 via-cyan-300 to-blue-200',
    heroBgClass: 'from-sky-50/80 via-white to-cyan-50/70',
    cardBorderClass: 'border-sky-100/90 hover:border-sky-300/80',
    openBtnClass:
      'border-sky-200 bg-sky-50 text-sky-700 group-hover:border-sky-500 group-hover:bg-sky-500 group-hover:text-white',
  },
  {
    id: 'headphones',
    label: 'Headphones',
    placeholder: 'e.g. Sony WH-1000XM5',
    multiBattery: false,
    icon: HeadphonesIcon,
    badgeClass: 'bg-violet-50 text-violet-700 ring-violet-200/80',
    iconBgClass: 'from-violet-100/90 to-purple-50 text-violet-600 ring-violet-200/60',
    accentBarClass: 'from-violet-300 via-purple-300 to-fuchsia-200',
    heroBgClass: 'from-violet-50/80 via-white to-purple-50/70',
    cardBorderClass: 'border-violet-100/90 hover:border-violet-300/80',
    openBtnClass:
      'border-violet-200 bg-violet-50 text-violet-700 group-hover:border-violet-500 group-hover:bg-violet-500 group-hover:text-white',
  },
  {
    id: 'speaker',
    label: 'Speaker',
    placeholder: 'e.g. JBL Flip 6',
    multiBattery: false,
    icon: SpeakerIcon,
    badgeClass: 'bg-amber-50 text-amber-700 ring-amber-200/80',
    iconBgClass: 'from-amber-100/90 to-orange-50 text-amber-600 ring-amber-200/60',
    accentBarClass: 'from-amber-300 via-orange-200 to-rose-200',
    heroBgClass: 'from-amber-50/80 via-white to-orange-50/70',
    cardBorderClass: 'border-amber-100/90 hover:border-amber-300/80',
    openBtnClass:
      'border-amber-200 bg-amber-50 text-amber-700 group-hover:border-amber-500 group-hover:bg-amber-500 group-hover:text-white',
  },
  {
    id: 'other',
    label: 'Other',
    placeholder: 'e.g. Bluetooth Tracker / Band',
    multiBattery: false,
    icon: DeviceIcon,
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    iconBgClass: 'from-slate-100 to-slate-50 text-slate-600 ring-slate-200/80',
    accentBarClass: 'from-slate-300 via-slate-200 to-sky-200',
    heroBgClass: 'from-slate-50 via-white to-sky-50/40',
    cardBorderClass: 'border-slate-200/90 hover:border-slate-300',
    openBtnClass:
      'border-slate-200 bg-slate-50 text-slate-700 group-hover:border-slate-700 group-hover:bg-slate-700 group-hover:text-white',
  },
];

export function getDeviceTypeMeta(typeId) {
  return DEVICE_TYPES.find((t) => t.id === typeId) || DEVICE_TYPES[0];
}

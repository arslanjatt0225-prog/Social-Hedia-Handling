import { ItemColor, ThemePalette } from '../types/planner';

export interface PaletteTokens {
  id: ThemePalette;
  label: string;
  swatchHex: string;
  secondaryHex: string;
  primaryBtn: string;
  primaryRing: string;
  sidebarActiveBg: string;
  sidebarActiveIcon: string;
  accentText: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  accentSoftText: string;
  heroGradient: string;
  progressFill: string;
  selectedCellClass: string;
  todayBadgeClass: string;
}

export const THEME_PALETTES: Record<ThemePalette, PaletteTokens> = {
  emerald: {
    id: 'emerald',
    label: 'Academy Emerald',
    swatchHex: '#047857',
    secondaryHex: '#0D9488',
    primaryBtn: 'bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white shadow-sm',
    primaryRing: 'focus-visible:ring-emerald-700',
    sidebarActiveBg: 'bg-gradient-to-r from-emerald-800 to-teal-700 text-white shadow-sm',
    sidebarActiveIcon: 'text-amber-300',
    accentText: 'text-emerald-700',
    accentSoftBg: 'bg-emerald-50',
    accentSoftBorder: 'border-emerald-200',
    accentSoftText: 'text-emerald-800',
    heroGradient: 'from-emerald-700 via-teal-700 to-cyan-700',
    progressFill: 'bg-gradient-to-r from-emerald-600 to-teal-500',
    selectedCellClass: 'bg-emerald-50/80 ring-2 ring-inset ring-emerald-700',
    todayBadgeClass: 'bg-emerald-700 text-white',
  },
  sapphire: {
    id: 'sapphire',
    label: 'Royal Sapphire',
    swatchHex: '#1D4ED8',
    secondaryHex: '#0284C7',
    primaryBtn: 'bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white shadow-sm',
    primaryRing: 'focus-visible:ring-blue-700',
    sidebarActiveBg: 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-sm',
    sidebarActiveIcon: 'text-amber-300',
    accentText: 'text-blue-700',
    accentSoftBg: 'bg-blue-50',
    accentSoftBorder: 'border-blue-200',
    accentSoftText: 'text-blue-800',
    heroGradient: 'from-blue-700 via-indigo-700 to-sky-600',
    progressFill: 'bg-gradient-to-r from-blue-600 to-indigo-500',
    selectedCellClass: 'bg-blue-50/80 ring-2 ring-inset ring-blue-700',
    todayBadgeClass: 'bg-blue-700 text-white',
  },
  violet: {
    id: 'violet',
    label: 'Scholarly Violet',
    swatchHex: '#6D28D9',
    secondaryHex: '#7C3AED',
    primaryBtn: 'bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-800 hover:to-purple-800 text-white shadow-sm',
    primaryRing: 'focus-visible:ring-violet-700',
    sidebarActiveBg: 'bg-gradient-to-r from-violet-700 to-purple-700 text-white shadow-sm',
    sidebarActiveIcon: 'text-amber-300',
    accentText: 'text-violet-700',
    accentSoftBg: 'bg-violet-50',
    accentSoftBorder: 'border-violet-200',
    accentSoftText: 'text-violet-800',
    heroGradient: 'from-violet-700 via-purple-700 to-fuchsia-600',
    progressFill: 'bg-gradient-to-r from-violet-600 to-purple-500',
    selectedCellClass: 'bg-violet-50/80 ring-2 ring-inset ring-violet-700',
    todayBadgeClass: 'bg-violet-700 text-white',
  },
  amber: {
    id: 'amber',
    label: 'Warm Amber Gold',
    swatchHex: '#B45309',
    secondaryHex: '#D97706',
    primaryBtn: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-sm',
    primaryRing: 'focus-visible:ring-amber-600',
    sidebarActiveBg: 'bg-gradient-to-r from-amber-700 to-orange-600 text-white shadow-sm',
    sidebarActiveIcon: 'text-amber-100',
    accentText: 'text-amber-700',
    accentSoftBg: 'bg-amber-50',
    accentSoftBorder: 'border-amber-200',
    accentSoftText: 'text-amber-800',
    heroGradient: 'from-amber-600 via-orange-600 to-rose-600',
    progressFill: 'bg-gradient-to-r from-amber-500 to-orange-500',
    selectedCellClass: 'bg-amber-50/80 ring-2 ring-inset ring-amber-600',
    todayBadgeClass: 'bg-amber-600 text-white',
  },
  rose: {
    id: 'rose',
    label: 'Crimson Rose',
    swatchHex: '#BE123C',
    secondaryHex: '#E11D48',
    primaryBtn: 'bg-gradient-to-r from-rose-700 to-pink-700 hover:from-rose-800 hover:to-pink-800 text-white shadow-sm',
    primaryRing: 'focus-visible:ring-rose-700',
    sidebarActiveBg: 'bg-gradient-to-r from-rose-700 to-pink-700 text-white shadow-sm',
    sidebarActiveIcon: 'text-amber-200',
    accentText: 'text-rose-700',
    accentSoftBg: 'bg-rose-50',
    accentSoftBorder: 'border-rose-200',
    accentSoftText: 'text-rose-800',
    heroGradient: 'from-rose-700 via-pink-700 to-orange-600',
    progressFill: 'bg-gradient-to-r from-rose-600 to-pink-500',
    selectedCellClass: 'bg-rose-50/80 ring-2 ring-inset ring-rose-700',
    todayBadgeClass: 'bg-rose-700 text-white',
  },
};

export const ITEM_COLOR_CLASSES: Record<
  ItemColor,
  { dot: string; bg: string; text: string; bar: string }
> = {
  emerald: {
    dot: 'bg-emerald-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    bar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
  },
  sky: {
    dot: 'bg-sky-500',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    bar: 'bg-gradient-to-r from-sky-500 to-blue-500',
  },
  violet: {
    dot: 'bg-violet-500',
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    bar: 'bg-gradient-to-r from-violet-500 to-purple-500',
  },
  amber: {
    dot: 'bg-amber-500',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
  },
  rose: {
    dot: 'bg-rose-500',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    bar: 'bg-gradient-to-r from-rose-500 to-pink-500',
  },
  teal: {
    dot: 'bg-teal-500',
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    bar: 'bg-gradient-to-r from-teal-500 to-cyan-500',
  },
};

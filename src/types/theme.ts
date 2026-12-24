export type ColorThemeKey =
  | 'amberNoir'
  | 'forestManuscript'
  | 'terracottaJournal'
  | 'midnightBlue'
  | 'plumSand'
  | 'lightPaper';

export interface ColorThemeConfig {
  id: ColorThemeKey;
  name: string;
  dotBg: string;
  textPrimary: string;
  textLight: string;
  gradientText: string;
  btnPrimary: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  borderAccent: string;
  ringAccent: string;
  shadowGlow: string;
  chartBarSelected: string;
  chartBarToday: string;
  chartBarRegular: string;
  swatchBg: string;
  activeFilterBtn: string;
}

export const COLOR_THEMES: Record<ColorThemeKey, ColorThemeConfig> = {
  amberNoir: {
    id: 'amberNoir',
    name: 'Amber Noir',
    dotBg: 'bg-amber-400',
    textPrimary: 'text-amber-400',
    textLight: 'text-amber-300',
    gradientText: 'from-amber-300 to-orange-400',
    btnPrimary: 'bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold',
    badgeBg: 'bg-amber-500/20',
    badgeBorder: 'border-amber-500/40',
    badgeText: 'text-amber-300',
    borderAccent: 'border-amber-500',
    ringAccent: 'ring-amber-500',
    shadowGlow: 'shadow-[0_0_15px_rgba(217,154,61,0.18)]',
    chartBarSelected: '#D99A3D',
    chartBarToday: '#F2B95E',
    chartBarRegular: '#8C6125',
    swatchBg: '#D99A3D',
    activeFilterBtn: 'bg-amber-400 text-stone-950'
  },
  forestManuscript: {
    id: 'forestManuscript',
    name: 'Forest Manuscript',
    dotBg: 'bg-emerald-400',
    textPrimary: 'text-emerald-400',
    textLight: 'text-emerald-300',
    gradientText: 'from-emerald-300 to-lime-400',
    btnPrimary: 'bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold',
    badgeBg: 'bg-emerald-500/20',
    badgeBorder: 'border-emerald-500/40',
    badgeText: 'text-emerald-300',
    borderAccent: 'border-emerald-500',
    ringAccent: 'ring-emerald-500',
    shadowGlow: 'shadow-[0_0_15px_rgba(95,145,103,0.18)]',
    chartBarSelected: '#789B6D',
    chartBarToday: '#A8BD83',
    chartBarRegular: '#45634A',
    swatchBg: '#789B6D',
    activeFilterBtn: 'bg-emerald-400 text-emerald-950'
  },
  terracottaJournal: {
    id: 'terracottaJournal',
    name: 'Terracotta Journal',
    dotBg: 'bg-orange-400',
    textPrimary: 'text-orange-400',
    textLight: 'text-orange-300',
    gradientText: 'from-orange-300 to-red-400',
    btnPrimary: 'bg-orange-400 hover:bg-orange-300 text-orange-950 font-bold',
    badgeBg: 'bg-orange-500/20',
    badgeBorder: 'border-orange-500/40',
    badgeText: 'text-orange-300',
    borderAccent: 'border-orange-500',
    ringAccent: 'ring-orange-500',
    shadowGlow: 'shadow-[0_0_15px_rgba(194,103,73,0.18)]',
    chartBarSelected: '#C26749',
    chartBarToday: '#E28B5D',
    chartBarRegular: '#7D3D32',
    swatchBg: '#C26749',
    activeFilterBtn: 'bg-orange-400 text-orange-950'
  },
  midnightBlue: {
    id: 'midnightBlue',
    name: 'Midnight Blue',
    dotBg: 'bg-sky-400',
    textPrimary: 'text-sky-400',
    textLight: 'text-sky-300',
    gradientText: 'from-sky-300 to-indigo-400',
    btnPrimary: 'bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold',
    badgeBg: 'bg-sky-500/20',
    badgeBorder: 'border-sky-500/40',
    badgeText: 'text-sky-300',
    borderAccent: 'border-sky-500',
    ringAccent: 'ring-sky-500',
    shadowGlow: 'shadow-[0_0_15px_rgba(91,137,166,0.18)]',
    chartBarSelected: '#5B89A6',
    chartBarToday: '#8DB5CC',
    chartBarRegular: '#34556E',
    swatchBg: '#5B89A6',
    activeFilterBtn: 'bg-sky-400 text-slate-950'
  },
  plumSand: {
    id: 'plumSand',
    name: 'Plum & Sand',
    dotBg: 'bg-fuchsia-400',
    textPrimary: 'text-fuchsia-400',
    textLight: 'text-fuchsia-300',
    gradientText: 'from-fuchsia-300 to-amber-300',
    btnPrimary: 'bg-fuchsia-400 hover:bg-fuchsia-300 text-fuchsia-950 font-bold',
    badgeBg: 'bg-fuchsia-500/20',
    badgeBorder: 'border-fuchsia-500/40',
    badgeText: 'text-fuchsia-300',
    borderAccent: 'border-fuchsia-500',
    ringAccent: 'ring-fuchsia-500',
    shadowGlow: 'shadow-[0_0_15px_rgba(155,104,145,0.18)]',
    chartBarSelected: '#9B6891',
    chartBarToday: '#C69AB7',
    chartBarRegular: '#63435F',
    swatchBg: '#9B6891',
    activeFilterBtn: 'bg-fuchsia-400 text-fuchsia-950'
  },
  lightPaper: {
    id: 'lightPaper',
    name: 'Light Paper',
    dotBg: 'bg-stone-400',
    textPrimary: 'text-stone-600',
    textLight: 'text-stone-500',
    gradientText: 'from-stone-600 to-amber-700',
    btnPrimary: 'bg-stone-700 hover:bg-stone-600 text-stone-50 font-bold',
    badgeBg: 'bg-stone-500/15',
    badgeBorder: 'border-stone-400/60',
    badgeText: 'text-stone-600',
    borderAccent: 'border-stone-500',
    ringAccent: 'ring-stone-500',
    shadowGlow: 'shadow-[0_0_15px_rgba(120,113,108,0.16)]',
    chartBarSelected: '#A16207',
    chartBarToday: '#D6A84F',
    chartBarRegular: '#A8A29E',
    swatchBg: '#D6C4A1',
    activeFilterBtn: 'bg-stone-700 text-stone-50'
  }
};

export const AVATAR_COLORS = [
  { id: 'amber', name: 'طلایی', bgClass: 'bg-amber-500/20 text-amber-400 border-amber-500/40' },
  { id: 'emerald', name: 'زمردی', bgClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' },
  { id: 'blue', name: 'آبی', bgClass: 'bg-sky-500/20 text-sky-400 border-sky-500/40' },
  { id: 'orange', name: 'نارنجی', bgClass: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
  { id: 'fuchsia', name: 'ارغوانی', bgClass: 'bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/40' },
  { id: 'stone', name: 'خاکی', bgClass: 'bg-stone-500/20 text-stone-300 border-stone-500/40' }
];

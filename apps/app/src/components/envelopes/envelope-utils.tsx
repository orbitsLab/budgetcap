import {
  BookOpenIcon,
  BriefcaseIcon,
  CarIcon,
  CoffeeIcon,
  DumbbellIcon,
  FilmIcon,
  GamepadIcon,
  GiftIcon,
  HeartIcon,
  HomeIcon,
  MusicIcon,
  PiggyBankIcon,
  PlaneIcon,
  ShoppingBagIcon,
  UtensilsIcon,
  ZapIcon,
} from '@budgetcap/ui/icons';
import type { EnvelopeColor, EnvelopeIcon } from '@/lib/seed';

export const iconMap: Record<EnvelopeIcon, React.ReactNode> = {
  home: <HomeIcon className="size-4" />,
  utensils: <UtensilsIcon className="size-4" />,
  car: <CarIcon className="size-4" />,
  'shopping-bag': <ShoppingBagIcon className="size-4" />,
  heart: <HeartIcon className="size-4" />,
  book: <BookOpenIcon className="size-4" />,
  plane: <PlaneIcon className="size-4" />,
  gamepad: <GamepadIcon className="size-4" />,
  zap: <ZapIcon className="size-4" />,
  gift: <GiftIcon className="size-4" />,
  coffee: <CoffeeIcon className="size-4" />,
  briefcase: <BriefcaseIcon className="size-4" />,
  music: <MusicIcon className="size-4" />,
  film: <FilmIcon className="size-4" />,
  dumbbell: <DumbbellIcon className="size-4" />,
  'piggy-bank': <PiggyBankIcon className="size-4" />,
};

export const iconOptions: { value: EnvelopeIcon; label: string }[] = [
  { value: 'home', label: 'Home' },
  { value: 'utensils', label: 'Food' },
  { value: 'car', label: 'Transport' },
  { value: 'shopping-bag', label: 'Shopping' },
  { value: 'heart', label: 'Health' },
  { value: 'book', label: 'Education' },
  { value: 'plane', label: 'Travel' },
  { value: 'gamepad', label: 'Gaming' },
  { value: 'zap', label: 'Utilities' },
  { value: 'gift', label: 'Gifts' },
  { value: 'coffee', label: 'Coffee' },
  { value: 'briefcase', label: 'Work' },
  { value: 'music', label: 'Music' },
  { value: 'film', label: 'Movies' },
  { value: 'dumbbell', label: 'Fitness' },
  { value: 'piggy-bank', label: 'Savings' },
];

export type ColorConfig = {
  bg: string;
  text: string;
  fill: string;
  badge: string;
  progress: string;
  border: string;
  label: string;
};

export const colorMap: Record<EnvelopeColor, ColorConfig> = {
  emerald: {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    fill: '#10b981',
    badge:
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-emerald-500',
    border: 'border-emerald-500/20',
    label: 'Emerald',
  },
  blue: {
    bg: 'bg-blue-500/10',
    text: 'text-blue-600 dark:text-blue-400',
    fill: '#3b82f6',
    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-blue-500',
    border: 'border-blue-500/20',
    label: 'Blue',
  },
  violet: {
    bg: 'bg-violet-500/10',
    text: 'text-violet-600 dark:text-violet-400',
    fill: '#8b5cf6',
    badge:
      'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-violet-500',
    border: 'border-violet-500/20',
    label: 'Violet',
  },
  amber: {
    bg: 'bg-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
    fill: '#f59e0b',
    badge:
      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-amber-500',
    border: 'border-amber-500/20',
    label: 'Amber',
  },
  rose: {
    bg: 'bg-rose-500/10',
    text: 'text-rose-600 dark:text-rose-400',
    fill: '#f43f5e',
    badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-rose-500',
    border: 'border-rose-500/20',
    label: 'Rose',
  },
  cyan: {
    bg: 'bg-cyan-500/10',
    text: 'text-cyan-600 dark:text-cyan-400',
    fill: '#06b6d4',
    badge: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-cyan-500',
    border: 'border-cyan-500/20',
    label: 'Cyan',
  },
  orange: {
    bg: 'bg-orange-500/10',
    text: 'text-orange-600 dark:text-orange-400',
    fill: '#f97316',
    badge:
      'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-orange-500',
    border: 'border-orange-500/20',
    label: 'Orange',
  },
  indigo: {
    bg: 'bg-indigo-500/10',
    text: 'text-indigo-600 dark:text-indigo-400',
    fill: '#6366f1',
    badge:
      'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    progress: '[&_[data-slot=progress-indicator]]:bg-indigo-500',
    border: 'border-indigo-500/20',
    label: 'Indigo',
  },
};

export const colorOptions: EnvelopeColor[] = [
  'emerald',
  'blue',
  'violet',
  'amber',
  'cyan',
  'orange',
  'indigo',
];

import { formatCurrency, toMinor } from '@/lib/currency';
import {
  currentMonthKey,
  formatMonthKey,
  type MonthKey,
  parseMonthKey,
  shiftMonthKey,
  todayInputValue,
} from '@/lib/dates';
import { percentOf } from '@/lib/percent';

/** Whole months from `from` to `to`; negative when `to` is earlier. */
function monthsBetween(from: MonthKey, to: MonthKey): number {
  const a = parseMonthKey(from);
  const b = parseMonthKey(to);
  return (b.year - a.year) * 12 + (b.month - a.month);
}

/**
 * Monthly amount that reaches `remainingMinor` by the deadline's month,
 * counting this month. Null without a deadline or with nothing left to save.
 */
export function monthlyNeeded(
  remainingMinor: number,
  deadline: string | null,
): number | null {
  if (!deadline || remainingMinor <= 0) return null;
  const monthsLeft = monthsBetween(
    currentMonthKey(),
    deadline.slice(0, 7) as MonthKey,
  );
  // Rounded up to a whole currency unit.
  const unit = toMinor(1);
  return monthsLeft > 0
    ? Math.ceil(remainingMinor / monthsLeft / unit) * unit
    : remainingMinor;
}

export interface GoalForecast {
  /** One line on how the goal is tracking. */
  message: string;
  /** Whether the line is a warning (behind or past the deadline). */
  warning: boolean;
}

/**
 * Plain-language forecast for a savings goal. The monthly rate is the
 * envelope's default fill; with a deadline it also says what is needed per
 * month to make it.
 */
export function goalForecast(goal: {
  savedMinor: number;
  targetMinor: number;
  monthlyMinor: number;
  deadline: string | null;
}): GoalForecast | null {
  const remaining = goal.targetMinor - goal.savedMinor;
  if (goal.targetMinor <= 0 || remaining <= 0) return null;

  const thisMonth = currentMonthKey();
  const rate = goal.monthlyMinor;
  const landsIn =
    rate > 0 ? shiftMonthKey(thisMonth, Math.ceil(remaining / rate)) : null;
  const atRate = landsIn
    ? `At ${formatCurrency(rate)}/month you reach it in ${formatMonthKey(landsIn, 'short')}.`
    : 'Set a monthly amount on this goal to see when you reach it.';

  if (!goal.deadline) return { message: atRate, warning: false };

  const deadlineMonth = goal.deadline.slice(0, 7) as MonthKey;
  const monthsLeft = monthsBetween(thisMonth, deadlineMonth);

  if (monthsLeft < 0) {
    return {
      message: landsIn
        ? `Past its date. ${atRate}`
        : `Past its date, with ${formatCurrency(remaining)} still to go.`,
      warning: true,
    };
  }
  if (monthsLeft === 0) {
    return {
      message: `${formatCurrency(remaining)} still needed this month.`,
      warning: true,
    };
  }

  const needed = monthlyNeeded(remaining, goal.deadline) ?? remaining;
  const onTrack = rate >= needed;
  return {
    message: onTrack
      ? `On track. ${atRate}`
      : `Needs ${formatCurrency(needed)}/month to make the date. ${atRate}`,
    warning: !onTrack,
  };
}

export type GoalStatus = 'on-track' | 'behind' | 'overdue' | 'reached';

export interface GoalProgress {
  savedMinor: number;
  targetMinor: number;
  /** Target minus saved, never below zero. */
  remainingMinor: number;
  /** Share of the target saved, 0–100 with 2 decimal places. */
  percent: number;
  status: GoalStatus;
  forecast: GoalForecast | null;
}

/**
 * Where a goal envelope stands: saved is what is left in the envelope.
 * Overdue means the deadline passed before the target was reached; behind
 * means the monthly default will not make the deadline.
 */
export function goalProgress(goal: {
  availableMinor: number;
  goalAmountMinor: number | null;
  initialAmountMinor: number;
  goalDeadline: string | null;
}): GoalProgress {
  const targetMinor = goal.goalAmountMinor ?? 0;
  const savedMinor = Math.max(goal.availableMinor, 0);
  const reached = targetMinor > 0 && savedMinor >= targetMinor;
  const overdue =
    !reached &&
    goal.goalDeadline !== null &&
    goal.goalDeadline.slice(0, 10) < todayInputValue();
  const forecast = goalForecast({
    savedMinor,
    targetMinor,
    monthlyMinor: goal.initialAmountMinor,
    deadline: goal.goalDeadline,
  });

  return {
    savedMinor,
    targetMinor,
    remainingMinor: Math.max(targetMinor - savedMinor, 0),
    percent: Math.min(percentOf(savedMinor, targetMinor), 100),
    status: reached
      ? 'reached'
      : overdue
        ? 'overdue'
        : forecast?.warning
          ? 'behind'
          : 'on-track',
    forecast,
  };
}

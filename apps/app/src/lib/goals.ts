import { formatCurrency } from '@/lib/currency';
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
 * Monthly amount that reaches `remainingPaise` by the deadline's month,
 * counting this month. Null without a deadline or with nothing left to save.
 */
export function monthlyNeeded(
  remainingPaise: number,
  deadline: string | null,
): number | null {
  if (!deadline || remainingPaise <= 0) return null;
  const monthsLeft = monthsBetween(
    currentMonthKey(),
    deadline.slice(0, 7) as MonthKey,
  );
  return monthsLeft > 0
    ? Math.ceil(remainingPaise / monthsLeft / 100) * 100
    : remainingPaise;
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
  savedPaise: number;
  targetPaise: number;
  monthlyPaise: number;
  deadline: string | null;
}): GoalForecast | null {
  const remaining = goal.targetPaise - goal.savedPaise;
  if (goal.targetPaise <= 0 || remaining <= 0) return null;

  const thisMonth = currentMonthKey();
  const rate = goal.monthlyPaise;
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
  savedPaise: number;
  targetPaise: number;
  /** Target minus saved, never below zero. */
  remainingPaise: number;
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
  availablePaise: number;
  goalAmountInPaise: number | null;
  initialAmountInPaise: number;
  goalDeadline: string | null;
}): GoalProgress {
  const targetPaise = goal.goalAmountInPaise ?? 0;
  const savedPaise = Math.max(goal.availablePaise, 0);
  const reached = targetPaise > 0 && savedPaise >= targetPaise;
  const overdue =
    !reached &&
    goal.goalDeadline !== null &&
    goal.goalDeadline.slice(0, 10) < todayInputValue();
  const forecast = goalForecast({
    savedPaise,
    targetPaise,
    monthlyPaise: goal.initialAmountInPaise,
    deadline: goal.goalDeadline,
  });

  return {
    savedPaise,
    targetPaise,
    remainingPaise: Math.max(targetPaise - savedPaise, 0),
    percent: Math.min(percentOf(savedPaise, targetPaise), 100),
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

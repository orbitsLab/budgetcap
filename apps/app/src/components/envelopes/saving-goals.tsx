'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@budgetcap/ui/components/drawer';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import { Progress } from '@budgetcap/ui/components/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { Textarea } from '@budgetcap/ui/components/textarea';
import {
  CalendarIcon,
  PlusIcon,
  TargetIcon,
  TrendingUpIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { motion } from '@budgetcap/ui/motion';
import { useState } from 'react';
import type { EnvelopeColor, EnvelopeIcon, SavingGoal } from '@/lib/seed';
import { colorMap, colorOptions, iconMap, iconOptions } from './envelope-utils';

export function AddGoalDrawer({ onAdd }: { onAdd: (g: SavingGoal) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('0');
  const [icon, setIcon] = useState<EnvelopeIcon>('piggy-bank');
  const [color, setColor] = useState<EnvelopeColor>('emerald');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');

  const reset = () => {
    setName('');
    setTarget('');
    setSaved('0');
    setIcon('piggy-bank');
    setColor('emerald');
    setDeadline('');
    setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !target) return;

    let formattedDeadline: string | undefined;
    if (deadline) {
      const d = new Date(deadline);
      formattedDeadline = d.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
    }

    onAdd({
      id: `sg-${Date.now()}`,
      name: name.trim(),
      icon,
      color,
      target: Number(target),
      saved: Number(saved) || 0,
      currency: 'USD',
      deadline: formattedDeadline,
      notes: notes.trim() || undefined,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    });

    reset();
    setOpen(false);
  };

  const cfg = colorMap[color];

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="right">
      <DrawerTrigger
        render={
          <Button size="sm" className="gap-1.5 text-xs">
            <PlusIcon className="size-3.5" />
            New Goal
          </Button>
        }
      />
      <DrawerContent className="h-full w-full border-l shadow-2xl sm:max-w-md">
        <DrawerHeader className="border-b px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-colors',
                cfg.bg,
                cfg.text,
              )}
            >
              <span className="scale-125">{iconMap[icon]}</span>
            </div>
            <div>
              <DrawerTitle className="text-base font-bold">
                New Saving Goal
              </DrawerTitle>
              <DrawerDescription className="mt-0.5 text-xs text-muted-foreground">
                Set up a target savings goal to track your financial milestone.
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <form
            id="add-goal-envelope-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="goal-name-env" className="text-xs">
                Goal Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="goal-name-env"
                placeholder="e.g. Emergency Fund"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="goal-target-env" className="text-xs">
                  Target Amount (USD) <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="goal-target-env"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="5000"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="h-9 text-sm"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="goal-saved-env" className="text-xs">
                  Already Saved (USD)
                </Label>
                <Input
                  id="goal-saved-env"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={saved}
                  onChange={(e) => setSaved(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-3">
              <div className="w-full space-y-1.5">
                <Label className="text-xs">
                  Icon <span className="text-rose-500">*</span>
                </Label>
                <Select
                  value={icon}
                  onValueChange={(v) => setIcon(v as EnvelopeIcon)}
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {iconOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        <span className="flex items-center gap-2">
                          {iconMap[o.value]}
                          {o.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full space-y-1.5">
                <Label className="text-xs">
                  Color <span className="text-rose-500">*</span>
                </Label>
                <Select
                  value={color}
                  onValueChange={(v) => setColor(v as EnvelopeColor)}
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {colorOptions.map((c) => (
                      <SelectItem key={c} value={c}>
                        <span className="flex items-center gap-2">
                          <span
                            className="size-3 rounded-full"
                            style={{ backgroundColor: colorMap[c].fill }}
                          />
                          {colorMap[c].label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-deadline-env" className="text-xs">
                Target Deadline (optional)
              </Label>
              <Input
                id="goal-deadline-env"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-notes-env" className="text-xs">
                Notes (optional)
              </Label>
              <Textarea
                id="goal-notes-env"
                placeholder="Why are you saving for this?"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[72px] resize-none text-xs"
              />
            </div>
          </form>
        </div>
        <DrawerFooter className="flex-row justify-end gap-2 border-t bg-muted/20 px-6 py-4">
          <DrawerClose
            render={
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            }
          />
          <Button
            type="submit"
            form="add-goal-envelope-form"
            size="sm"
            className="gap-1.5"
          >
            <PlusIcon className="size-3.5" />
            Create Goal
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

function GoalCard({ goal, index }: { goal: SavingGoal; index: number }) {
  const cfg = colorMap[goal.color];
  const pct = Math.min(Math.round((goal.saved / goal.target) * 100), 100);
  const remaining = goal.target - goal.saved;
  const done = goal.saved >= goal.target;

  let daysLeft: number | null = null;
  if (goal.deadline) {
    daysLeft = Math.ceil(
      (new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: index * 0.07,
        duration: 0.35,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="relative overflow-hidden rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-xl',
              cfg.bg,
              cfg.text,
            )}
          >
            {iconMap[goal.icon]}
          </div>
          <div>
            <p className="font-semibold leading-tight">{goal.name}</p>
            {goal.notes && (
              <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-1">
                {goal.notes}
              </p>
            )}
          </div>
        </div>
        {done && (
          <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            Complete ✓
          </span>
        )}
      </div>

      {/* Ring + stats */}
      <div className="mt-4 flex items-center gap-4 pl-3">
        <div className="relative size-16 shrink-0">
          <svg className="size-16 -rotate-90" viewBox="0 0 56 56">
            <title>Goal Progress</title>
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              className="text-muted/40"
            />
            <motion.circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke={cfg.fill}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 22}
              initial={{ strokeDashoffset: 2 * Math.PI * 22 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 22 * (1 - pct / 100) }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold tabular-nums">{pct}%</span>
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Saved</span>
            <span className="font-semibold tabular-nums">
              ${goal.saved.toLocaleString('en-US')}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Target</span>
            <span className="font-semibold tabular-nums">
              ${goal.target.toLocaleString('en-US')}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Remaining</span>
            <span
              className={cn(
                'font-semibold tabular-nums',
                done ? 'text-emerald-600 dark:text-emerald-400' : cfg.text,
              )}
            >
              ${remaining.toLocaleString('en-US')}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t pl-3 pt-3">
        {goal.deadline ? (
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <CalendarIcon className="size-3" />
            <span>{goal.deadline}</span>
            {daysLeft !== null && (
              <span
                className={cn(
                  'font-medium',
                  daysLeft < 30 ? 'text-rose-500' : '',
                )}
              >
                ({daysLeft}d left)
              </span>
            )}
          </div>
        ) : (
          <span className="text-[11px] text-muted-foreground">No deadline</span>
        )}
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <TrendingUpIcon className="size-3" />
          <span className="tabular-nums">{pct}% funded</span>
        </div>
      </div>
    </motion.div>
  );
}

export function SavingGoalsSection({
  goals,
  onAddGoal,
}: {
  goals: SavingGoal[];
  onAddGoal: (g: SavingGoal) => void;
}) {
  const totalTarget = goals.reduce((s, g) => s + g.target, 0);
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
  const overallPct =
    totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold tracking-tight">
            <TargetIcon className="size-4 text-primary" />
            Saving Goals
          </h2>
          <p className="text-xs text-muted-foreground">
            ${totalSaved.toLocaleString('en-US')} saved of $
            {totalTarget.toLocaleString('en-US')} total · {overallPct}% funded
          </p>
        </div>
        <AddGoalDrawer onAdd={onAddGoal} />
      </div>

      {/* Overall progress */}
      <div className="rounded-2xl border bg-card px-5 py-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {goals.length} active goals
          </span>
          <span className="font-semibold tabular-nums">
            ${totalSaved.toLocaleString('en-US')} / $
            {totalTarget.toLocaleString('en-US')}
          </span>
        </div>
        <Progress
          value={overallPct}
          className="h-2.5 [&_[data-slot=progress-indicator]]:bg-primary"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {goals.map((g, i) => (
          <GoalCard key={g.id} goal={g} index={i} />
        ))}
      </div>
    </div>
  );
}

'use client';

import { Button } from '@budgetcap/ui/components/button';
import { Card, CardContent } from '@budgetcap/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@budgetcap/ui/components/dialog';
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
  CheckCircle2Icon,
  PencilIcon,
  PlusIcon,
  TargetIcon,
  Trash2Icon,
  TrendingUpIcon,
  TrophyIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { AnimatePresence, motion } from '@budgetcap/ui/motion';
import { useEffect, useState } from 'react';
import { ConfirmDeleteModal } from '@/components/envelopes/envelope-card';
import {
  colorMap,
  colorOptions,
  iconMap,
  iconOptions,
} from '@/components/envelopes/envelope-utils';
import {
  type EnvelopeColor,
  type EnvelopeIcon,
  type SavingGoal,
  savingGoals as seedGoals,
} from '@/lib/seed';

// ── Add Contribution Modal ───────────────────────────────────────────────────

function AddContributionDialog({
  goal,
  onAddAmount,
}: {
  goal: SavingGoal;
  onAddAmount: (goalId: string, amount: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseFloat(amount);
    if (Number.isNaN(num) || num <= 0) return;
    onAddAmount(goal.id, num);
    setAmount('');
    setOpen(false);
  };

  const cfg = colorMap[goal.color];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs font-semibold hover:border-primary"
          >
            <PlusIcon className="size-3.5 text-primary" />
            Add Funds
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="border-b px-6 pb-4 pt-6 text-left">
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
              <DialogTitle className="text-base font-bold">
                Add Funds to &quot;{goal.name}&quot;
              </DialogTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Current saved: ${goal.saved.toLocaleString('en-US')} / $
                {goal.target.toLocaleString('en-US')}
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="add-amount" className="text-xs">
              Contribution Amount (USD) <span className="text-rose-500">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground select-none">
                $
              </span>
              <Input
                id="add-amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="100.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-7 h-10 text-sm font-medium"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" className="gap-1.5 font-medium">
              <PlusIcon className="size-3.5" />
              Deposit Funds
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Add Goal Drawer ───────────────────────────────────────────────────────────

function AddGoalDrawer({ onAdd }: { onAdd: (g: SavingGoal) => void }) {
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
          <Button
            size="sm"
            className="gap-1.5 text-xs font-semibold cursor-pointer"
          >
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
            id="add-goal-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="goal-name" className="text-xs">
                Goal Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="goal-name"
                placeholder="e.g. Emergency Fund"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="goal-target" className="text-xs">
                  Target Amount (USD) <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="goal-target"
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
                <Label htmlFor="goal-saved" className="text-xs">
                  Initial Deposit (USD)
                </Label>
                <Input
                  id="goal-saved"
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
              <Label htmlFor="goal-deadline" className="text-xs">
                Target Deadline (optional)
              </Label>
              <Input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-notes" className="text-xs">
                Notes (optional)
              </Label>
              <Textarea
                id="goal-notes"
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
            form="add-goal-form"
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

// ── Edit Goal Drawer ──────────────────────────────────────────────────────────

function EditGoalDrawer({
  goal,
  open,
  onOpenChange,
  onSave,
}: {
  goal: SavingGoal | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (g: SavingGoal) => void;
}) {
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('');
  const [icon, setIcon] = useState<EnvelopeIcon>('piggy-bank');
  const [color, setColor] = useState<EnvelopeColor>('emerald');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (goal) {
      setName(goal.name);
      setTarget(String(goal.target));
      setSaved(String(goal.saved));
      setIcon(goal.icon);
      setColor(goal.color);
      setDeadline(
        goal.deadline
          ? new Date(goal.deadline).toISOString().split('T')[0]
          : '',
      );
      setNotes(goal.notes || '');
    }
  }, [goal]);

  if (!goal) return null;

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

    onSave({
      ...goal,
      name: name.trim(),
      target: Number(target),
      saved: Number(saved) || 0,
      icon,
      color,
      deadline: formattedDeadline,
      notes: notes.trim() || undefined,
    });

    onOpenChange(false);
  };

  const cfg = colorMap[color];

  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="right">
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
                Edit Saving Goal
              </DrawerTitle>
              <DrawerDescription className="mt-0.5 text-xs text-muted-foreground">
                Update savings goal target, deadline, or color.
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <form
            id="edit-goal-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="edit-goal-name" className="text-xs">
                Goal Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="edit-goal-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-goal-target" className="text-xs">
                  Target Amount (USD) <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="edit-goal-target"
                  type="number"
                  min="1"
                  step="0.01"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="h-9 text-sm"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-goal-saved" className="text-xs">
                  Current Saved (USD)
                </Label>
                <Input
                  id="edit-goal-saved"
                  type="number"
                  min="0"
                  step="0.01"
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
              <Label htmlFor="edit-goal-deadline" className="text-xs">
                Target Deadline (optional)
              </Label>
              <Input
                id="edit-goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-goal-notes" className="text-xs">
                Notes (optional)
              </Label>
              <Textarea
                id="edit-goal-notes"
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
            form="edit-goal-form"
            size="sm"
            className="gap-1.5"
          >
            Save Changes
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

// ── Goal Card ─────────────────────────────────────────────────────────────────

function GoalCard({
  goal,
  index,
  onAddAmount,
  onEdit,
  onDelete,
}: {
  goal: SavingGoal;
  index: number;
  onAddAmount: (goalId: string, amount: number) => void;
  onEdit?: (goal: SavingGoal) => void;
  onDelete?: (id: string) => void;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const cfg = colorMap[goal.color];
  const pct = Math.min(Math.round((goal.saved / goal.target) * 100), 100);
  const remaining = Math.max(goal.target - goal.saved, 0);
  const done = goal.saved >= goal.target;

  let daysLeft: number | null = null;
  if (goal.deadline) {
    daysLeft = Math.ceil(
      (new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: index * 0.07,
          duration: 0.35,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-2xl shadow-2xs transition-transform group-hover:scale-105',
                cfg.bg,
                cfg.text,
              )}
            >
              <span className="scale-110">{iconMap[goal.icon]}</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-foreground leading-tight truncate">
                {goal.name}
              </h3>
              {goal.notes && (
                <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                  {goal.notes}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {done ? (
              <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2Icon className="size-3.5" /> Complete
              </span>
            ) : null}

            {onEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 opacity-70 group-hover:opacity-100 hover:text-foreground hover:bg-muted transition-opacity"
                onClick={() => onEdit(goal)}
                title="Edit goal"
              >
                <PencilIcon className="size-3.5" />
              </Button>
            )}

            {onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 opacity-70 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/10 transition-opacity"
                onClick={() => setDeleteOpen(true)}
                title="Delete goal"
              >
                <Trash2Icon className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Ring + stats */}
        <div className="mt-4 flex items-center gap-4 rounded-xl bg-muted/20 p-3 border border-border/40 ml-3">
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
                animate={{
                  strokeDashoffset: 2 * Math.PI * 22 * (1 - pct / 100),
                }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-bold tabular-nums">{pct}%</span>
            </div>
          </div>
          <div className="flex-1 space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Saved</span>
              <span className="font-bold tabular-nums text-foreground">
                ${goal.saved.toLocaleString('en-US')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Target</span>
              <span className="font-semibold tabular-nums text-foreground">
                ${goal.target.toLocaleString('en-US')}
              </span>
            </div>
            <div className="flex items-center justify-between pt-0.5 border-t border-border/40">
              <span className="text-muted-foreground font-medium">
                Remaining
              </span>
              <span
                className={cn(
                  'font-bold tabular-nums',
                  done
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-foreground',
                )}
              >
                ${remaining.toLocaleString('en-US')}
              </span>
            </div>
          </div>
        </div>

        {/* Action & Footer */}
        <div className="mt-4 flex items-center justify-between border-t ml-3 pt-3">
          {goal.deadline ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarIcon className="size-3.5" />
              <span>{goal.deadline}</span>
              {daysLeft !== null && (
                <span
                  className={cn(
                    'font-medium text-[11px]',
                    daysLeft < 30 ? 'text-rose-500 font-semibold' : '',
                  )}
                >
                  ({daysLeft}d left)
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">
              No target date
            </span>
          )}

          <div className="flex items-center gap-2">
            {!done && (
              <AddContributionDialog goal={goal} onAddAmount={onAddAmount} />
            )}
          </div>
        </div>
      </motion.div>

      {onDelete && (
        <ConfirmDeleteModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={`Delete "${goal.name}" goal?`}
          description="Are you sure you want to delete this saving goal? Saved progress data will be removed."
          onConfirm={() => onDelete(goal.id)}
        />
      )}
    </>
  );
}

// ── Main Goals Page Client ───────────────────────────────────────────────────

export function GoalsPageClient() {
  const [goals, setGoals] = useState<SavingGoal[]>(seedGoals);

  const [editingGoal, setEditingGoal] = useState<SavingGoal | null>(null);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);

  const totalTarget = goals.reduce((s, g) => s + g.target, 0);
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
  const overallPct =
    totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;
  const completedCount = goals.filter((g) => g.saved >= g.target).length;

  const handleAddGoal = (newGoal: SavingGoal) => {
    setGoals((prev) => [newGoal, ...prev]);
  };

  const handleEditGoal = (updatedGoal: SavingGoal) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === updatedGoal.id ? updatedGoal : g)),
    );
  };

  const openEditGoal = (goal: SavingGoal) => {
    setEditingGoal(goal);
    setEditDrawerOpen(true);
  };

  const handleDeleteGoal = (goalId: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  const handleAddAmount = (goalId: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goalId ? { ...g, saved: g.saved + amount } : g,
      ),
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Saving Goals</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track milestones, vacation funds, and long-term savings target.
          </p>
        </div>
        <AddGoalDrawer onAdd={handleAddGoal} />
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl shadow-xs">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <TrophyIcon className="size-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Saved</p>
              <p className="text-lg font-bold tabular-nums text-foreground">
                ${totalSaved.toLocaleString('en-US')}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-xs">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <TargetIcon className="size-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">
                Total Target
              </p>
              <p className="text-lg font-bold tabular-nums text-foreground">
                ${totalTarget.toLocaleString('en-US')}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-xs">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <TrendingUpIcon className="size-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">
                Milestones Achieved
              </p>
              <p className="text-lg font-bold tabular-nums text-foreground">
                {completedCount} of {goals.length} Goals
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Overall Progress Bar */}
      <Card className="rounded-2xl shadow-xs border">
        <CardContent className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              Overall Funding Progress
            </span>
            <span className="font-bold tabular-nums text-muted-foreground">
              ${totalSaved.toLocaleString('en-US')} / $
              {totalTarget.toLocaleString('en-US')} ({overallPct}%)
            </span>
          </div>
          <Progress
            value={overallPct}
            className="h-3 [&_[data-slot=progress-indicator]]:bg-emerald-500"
          />
        </CardContent>
      </Card>

      {/* Goals Grid */}
      <AnimatePresence mode="popLayout">
        {goals.length === 0 ? (
          <motion.div
            key="empty-goals"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border bg-card py-16 text-center"
          >
            <TargetIcon className="size-10 text-muted-foreground/30" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                No saving goals yet
              </p>
              <p className="text-xs text-muted-foreground">
                Create a goal to start tracking your savings progress.
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((g, i) => (
              <GoalCard
                key={g.id}
                goal={g}
                index={i}
                onAddAmount={handleAddAmount}
                onEdit={openEditGoal}
                onDelete={handleDeleteGoal}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <EditGoalDrawer
        goal={editingGoal}
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        onSave={handleEditGoal}
      />
    </div>
  );
}

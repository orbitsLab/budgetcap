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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { Textarea } from '@budgetcap/ui/components/textarea';
import { toast } from '@budgetcap/ui/components/toast';
import {
  LayoutGridIcon,
  LayoutListIcon,
  MaximizeIcon,
  PlusIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { AnimatePresence, motion } from '@budgetcap/ui/motion';
import { useEffect, useState } from 'react';
import {
  useCreateEnvelope,
  useCreateEnvelopeSet,
  useDeleteEnvelope,
  useDeleteEnvelopeSet,
  useUpdateEnvelope,
  useUpdateEnvelopeSet,
} from '@/hooks/use-budget';
import {
  useServerBudget,
  useUpdateAllocation,
} from '@/hooks/use-server-budget';
import { isDemoMode } from '@/lib/auth-client';
import {
  type Envelope,
  type EnvelopeColor,
  type EnvelopeGroup,
  type EnvelopeIcon,
  envelopes as seedEnvelopes,
  envelopeGroups as seedGroups,
} from '@/lib/seed';
import { type CardSize, EnvelopeCard } from './envelope-card';
import { AddGroupDialog, EnvelopeGroupsSection } from './envelope-groups';
import { colorMap, colorOptions, iconMap, iconOptions } from './envelope-utils';

// ── Add Envelope Drawer ───────────────────────────────────────────────────────

function AddEnvelopeDrawer({
  groups,
  onAdd,
  onAddGroup,
}: {
  groups: EnvelopeGroup[];
  onAdd: (e: Envelope, targetGroupId?: string) => void;
  onAddGroup: (g: EnvelopeGroup) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [budgeted, setBudgeted] = useState('');
  const [icon, setIcon] = useState<EnvelopeIcon>('home');
  const [color, setColor] = useState<EnvelopeColor>('blue');
  const [period, setPeriod] = useState<Envelope['period']>('monthly');
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [groupId, setGroupId] = useState<string>('none');
  const [notes, setNotes] = useState('');
  const [createGroupOpen, setCreateGroupOpen] = useState(false);

  const reset = () => {
    setName('');
    setBudgeted('');
    setIcon('home');
    setColor('blue');
    setPeriod('monthly');
    setStartDate(new Date().toISOString().split('T')[0]);
    setGroupId('none');
    setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !budgeted || !startDate) return;
    const newEnv: Envelope = {
      id: `env-${Date.now()}`,
      name: name.trim(),
      icon,
      color,
      budgeted: Number(budgeted),
      spent: 0,
      currency: 'USD',
      period,
      notes: notes.trim() || undefined,
      createdAt: new Date(startDate).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    };
    onAdd(newEnv, groupId !== 'none' ? groupId : undefined);
    reset();
    setOpen(false);
  };

  const cfg = colorMap[color];

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="right">
      <DrawerTrigger
        render={
          <Button size="sm" className="gap-1.5 text-xs cursor-pointer">
            <PlusIcon className="size-3.5" />
            New Envelope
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
                New Envelope
              </DrawerTitle>
              <DrawerDescription className="mt-0.5 text-xs text-muted-foreground">
                Create a spending category envelope to manage your budget limit.
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <form
            id="add-envelope-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="env-name" className="text-xs">
                Envelope Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="env-name"
                placeholder="e.g. Groceries"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="env-budget" className="text-xs">
                  Budget Amount (USD) <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="env-budget"
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="0.00"
                  value={budgeted}
                  onChange={(e) => setBudgeted(e.target.value)}
                  className="h-9 text-sm"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="env-date" className="text-xs">
                  Start Date <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="env-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 text-sm"
                  required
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

            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="env-group" className="text-xs">
                  Envelope Group (optional)
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-5 px-1.5 text-[11px] font-medium text-primary hover:bg-primary/10 hover:text-primary"
                  onClick={() => setCreateGroupOpen(true)}
                >
                  <PlusIcon className="mr-1 size-3" />
                  New Group
                </Button>
              </div>
              <Select
                value={groupId}
                onValueChange={(val) => {
                  if (val === 'create-new-group') {
                    setCreateGroupOpen(true);
                  } else {
                    setGroupId(val || 'none');
                  }
                }}
              >
                <SelectTrigger id="env-group" className="h-9 w-full text-xs">
                  <SelectValue placeholder="Select a group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">
                    <span className="text-muted-foreground">
                      Unassigned (No Group)
                    </span>
                  </SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-full"
                          style={{
                            backgroundColor:
                              colorMap[g.color]?.fill || '#3b82f6',
                          }}
                        />
                        {g.name}
                      </span>
                    </SelectItem>
                  ))}
                  <SelectItem value="create-new-group">
                    <span className="flex items-center gap-1.5 font-medium text-primary">
                      <PlusIcon className="size-3.5" />+ Create New Group
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
              <AddGroupDialog
                open={createGroupOpen}
                onOpenChange={setCreateGroupOpen}
                onAddGroup={(newGrp) => {
                  onAddGroup(newGrp);
                  setGroupId(newGrp.id);
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                Period <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={period}
                onValueChange={(v) => setPeriod(v as Envelope['period'])}
              >
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="env-notes" className="text-xs">
                Notes (optional)
              </Label>
              <Textarea
                id="env-notes"
                placeholder="What is this envelope for?"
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
            form="add-envelope-form"
            size="sm"
            className="gap-1.5"
          >
            <PlusIcon className="size-3.5" />
            Create Envelope
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

// ── Edit Envelope Drawer ──────────────────────────────────────────────────────

function EditEnvelopeDrawer({
  envelope,
  open,
  onOpenChange,
  groups,
  onSave,
}: {
  envelope: Envelope | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: EnvelopeGroup[];
  onSave: (e: Envelope, targetGroupId?: string) => void;
}) {
  const [name, setName] = useState('');
  const [budgeted, setBudgeted] = useState('');
  const [icon, setIcon] = useState<EnvelopeIcon>('home');
  const [color, setColor] = useState<EnvelopeColor>('blue');
  const [period, setPeriod] = useState<Envelope['period']>('monthly');
  const [groupId, setGroupId] = useState<string>('none');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (envelope) {
      setName(envelope.name);
      setBudgeted(String(envelope.budgeted));
      setIcon(envelope.icon);
      setColor(envelope.color);
      setPeriod(envelope.period);
      setNotes(envelope.notes || '');

      const currentGroup = groups.find((g) =>
        g.envelopeIds.includes(envelope.id),
      );
      setGroupId(currentGroup ? currentGroup.id : 'none');
    }
  }, [envelope, groups]);

  if (!envelope) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !budgeted) return;

    onSave(
      {
        ...envelope,
        name: name.trim(),
        budgeted: Number(budgeted),
        icon,
        color,
        period,
        notes: notes.trim() || undefined,
      },
      groupId !== 'none' ? groupId : undefined,
    );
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
                Edit Envelope
              </DrawerTitle>
              <DrawerDescription className="mt-0.5 text-xs text-muted-foreground">
                Update envelope settings and budget limits.
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <form
            id="edit-envelope-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="edit-env-name" className="text-xs">
                Envelope Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="edit-env-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-env-budget" className="text-xs">
                Budget Amount (USD) <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="edit-env-budget"
                type="number"
                min="1"
                step="0.01"
                value={budgeted}
                onChange={(e) => setBudgeted(e.target.value)}
                className="h-9 text-sm"
                required
              />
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

            <div className="w-full space-y-1.5">
              <Label htmlFor="edit-env-group" className="text-xs">
                Envelope Group (optional)
              </Label>
              <Select
                value={groupId}
                onValueChange={(val) => setGroupId(val || 'none')}
              >
                <SelectTrigger
                  id="edit-env-group"
                  className="h-9 w-full text-xs"
                >
                  <SelectValue placeholder="Select a group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">
                    <span className="text-muted-foreground">
                      Unassigned (No Group)
                    </span>
                  </SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-full"
                          style={{
                            backgroundColor:
                              colorMap[g.color]?.fill || '#3b82f6',
                          }}
                        />
                        {g.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                Period <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={period}
                onValueChange={(v) => setPeriod(v as Envelope['period'])}
              >
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-env-notes" className="text-xs">
                Notes (optional)
              </Label>
              <Textarea
                id="edit-env-notes"
                placeholder="What is this envelope for?"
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
            form="edit-envelope-form"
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

// ── Summary strip ─────────────────────────────────────────────────────────────

function SummaryStrip({ list }: { list: Envelope[] }) {
  const totalBudgeted = list.reduce((s, e) => s + e.budgeted, 0);
  const totalSpent = list.reduce((s, e) => s + e.spent, 0);
  const totalRemaining = totalBudgeted - totalSpent;
  const overCount = list.filter((e) => e.spent > e.budgeted).length;
  const onTrackCount = list.filter((e) => e.spent <= e.budgeted).length;

  const stats = [
    {
      label: 'Total Budgeted',
      value: `$${totalBudgeted.toLocaleString('en-US')}`,
      sub: `${list.length} envelopes`,
      color: 'text-foreground',
    },
    {
      label: 'Total Spent',
      value: `$${totalSpent.toLocaleString('en-US')}`,
      sub: `${totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0}% used`,
      color: 'text-foreground',
    },
    {
      label: 'Remaining',
      value: `$${Math.abs(totalRemaining).toLocaleString('en-US')}`,
      sub: totalRemaining < 0 ? 'over budget' : 'available',
      color:
        totalRemaining < 0
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'On Track',
      value: String(onTrackCount),
      sub: `${overCount} over budget`,
      color:
        overCount > 0
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-emerald-600 dark:text-emerald-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06 }}
          className="rounded-2xl border bg-card p-4"
        >
          <p className="text-xs text-muted-foreground">{s.label}</p>
          <p className={cn('mt-1 text-xl font-bold tabular-nums', s.color)}>
            {s.value}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{s.sub}</p>
        </motion.div>
      ))}
    </div>
  );
}

// ── Size toggle ───────────────────────────────────────────────────────────────

const sizeOptions: { key: CardSize; icon: React.ReactNode; label: string }[] = [
  {
    key: 'sm',
    icon: <LayoutListIcon className="size-3.5" />,
    label: 'Compact',
  },
  {
    key: 'md',
    icon: <LayoutGridIcon className="size-3.5" />,
    label: 'Default',
  },
  { key: 'lg', icon: <MaximizeIcon className="size-3.5" />, label: 'Large' },
];

type Tab = 'envelopes' | 'groups';
type FilterType = 'all' | 'on-track' | 'over' | 'full';

// ── Main Envelope Page Client ─────────────────────────────────────────────────

export function EnvelopePageClient() {
  const isDemo = isDemoMode();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const { data: serverBudget } = useServerBudget(month, year);
  const createEnvelopeMutation = useCreateEnvelope();
  const updateEnvelopeMutation = useUpdateEnvelope();
  const deleteEnvelopeMutation = useDeleteEnvelope();
  const createEnvelopeSetMutation = useCreateEnvelopeSet();
  const updateEnvelopeSetMutation = useUpdateEnvelopeSet();
  const deleteEnvelopeSetMutation = useDeleteEnvelopeSet();
  const updateAllocationMutation = useUpdateAllocation();

  const [list, setList] = useState<Envelope[]>(() =>
    isDemo ? seedEnvelopes : [],
  );
  const [groups, setGroups] = useState<EnvelopeGroup[]>(() =>
    isDemo ? seedGroups : [],
  );

  useEffect(() => {
    if (!isDemo && serverBudget && serverBudget.length > 0) {
      const realGroups: EnvelopeGroup[] = serverBudget.map((set) => ({
        id: set.id,
        name: set.name,
        color: 'blue' as const,
        envelopeIds: set.envelopes.map((e) => e.id),
        createdAt: new Date().toISOString(),
      }));

      const realList: Envelope[] = serverBudget.flatMap((set) =>
        set.envelopes.map((e) => ({
          id: e.id,
          name: e.name,
          budgeted: e.allocatedPaise / 100,
          spent: e.spentPaise / 100,
          available: e.availablePaise / 100,
          currency: 'INR',
          createdAt: new Date().toISOString(),
          icon: 'home' as const,
          color: 'blue' as const,
          period: 'monthly' as const,
          groupId: set.id,
          notes: '',
        })),
      );

      setGroups(realGroups);
      setList(realList);
    }
  }, [isDemo, serverBudget]);

  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');
  const [size, setSize] = useState<CardSize>('md');
  const [tab, setTab] = useState<Tab>('envelopes');

  // Edit envelope drawer state
  const [editingEnvelope, setEditingEnvelope] = useState<Envelope | null>(null);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);

  const filtered = list.filter((e) => {
    if (!e.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'on-track') return e.spent <= e.budgeted;
    if (filter === 'over') return e.spent > e.budgeted;
    if (filter === 'full') return e.spent >= e.budgeted;
    return true;
  });

  const gridCols =
    size === 'sm'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : size === 'lg'
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

  const filterButtons: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'on-track', label: 'On Track' },
    { key: 'over', label: 'Over Budget' },
    { key: 'full', label: 'Full' },
  ];

  const tabs: { key: Tab; label: string }[] = [
    { key: 'envelopes', label: 'Envelopes' },
    { key: 'groups', label: 'Grouped View' },
  ];

  const handleAddEnvelope = async (
    newEnv: Envelope,
    targetGroupId?: string,
  ) => {
    const addLocally = (id: string, groupId?: string) => {
      setList((prev) => [{ ...newEnv, id }, ...prev]);
      if (!groupId) return;
      setGroups((prevGroups) =>
        prevGroups.map((g) =>
          g.id === groupId ? { ...g, envelopeIds: [...g.envelopeIds, id] } : g,
        ),
      );
    };

    if (isDemo) {
      addLocally(newEnv.id, targetGroupId);
      return;
    }

    const groupId = targetGroupId ?? groups[0]?.id;
    if (!groupId) {
      toast.add({
        title: 'Create a group first',
        description: 'An envelope must belong to an envelope group.',
      });
      return;
    }

    try {
      const created = await createEnvelopeMutation.mutateAsync({
        envelopeSetId: groupId,
        name: newEnv.name,
        initialAmountInPaise: Math.round(newEnv.budgeted * 100),
      });

      if (newEnv.budgeted > 0) {
        await updateAllocationMutation.mutateAsync({
          envelopeId: created.id,
          month,
          year,
          amountInPaise: Math.round(newEnv.budgeted * 100),
        });
      }

      addLocally(created.id, groupId);
    } catch (err) {
      toast.add({
        title: 'Envelope could not be created',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleEditEnvelope = async (
    updatedEnv: Envelope,
    targetGroupId?: string,
  ) => {
    const saveLocally = () => {
      setList((prev) =>
        prev.map((e) => (e.id === updatedEnv.id ? updatedEnv : e)),
      );
      setGroups((prevGroups) =>
        prevGroups.map((g) => {
          const contains = g.envelopeIds.includes(updatedEnv.id);
          if (targetGroupId === g.id && !contains) {
            return { ...g, envelopeIds: [...g.envelopeIds, updatedEnv.id] };
          }
          if (targetGroupId !== g.id && contains) {
            return {
              ...g,
              envelopeIds: g.envelopeIds.filter((id) => id !== updatedEnv.id),
            };
          }
          return g;
        }),
      );
    };

    if (isDemo) {
      saveLocally();
      return;
    }

    try {
      await updateEnvelopeMutation.mutateAsync({
        envelopeId: updatedEnv.id,
        name: updatedEnv.name,
        ...(targetGroupId ? { envelopeSetId: targetGroupId } : {}),
        initialAmountInPaise: Math.round(updatedEnv.budgeted * 100),
      });

      await updateAllocationMutation.mutateAsync({
        envelopeId: updatedEnv.id,
        month,
        year,
        amountInPaise: Math.round(updatedEnv.budgeted * 100),
      });

      saveLocally();
    } catch (err) {
      toast.add({
        title: 'Envelope could not be updated',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const openEditEnvelope = (env: Envelope) => {
    setEditingEnvelope(env);
    setEditDrawerOpen(true);
  };

  const handleAddGroup = async (newGroup: EnvelopeGroup) => {
    if (isDemo) {
      setGroups((prev) => [newGroup, ...prev]);
      return;
    }

    try {
      const created = await createEnvelopeSetMutation.mutateAsync({
        name: newGroup.name,
      });
      setGroups((prev) => [{ ...newGroup, id: created.id }, ...prev]);
    } catch (err) {
      toast.add({
        title: 'Group could not be created',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleEditGroup = async (updatedGroup: EnvelopeGroup) => {
    if (isDemo) {
      setGroups((prev) =>
        prev.map((g) => (g.id === updatedGroup.id ? updatedGroup : g)),
      );
      return;
    }

    try {
      await updateEnvelopeSetMutation.mutateAsync({
        envelopeSetId: updatedGroup.id,
        name: updatedGroup.name,
      });
      setGroups((prev) =>
        prev.map((g) => (g.id === updatedGroup.id ? updatedGroup : g)),
      );
    } catch (err) {
      toast.add({
        title: 'Group could not be updated',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleDeleteEnvelope = async (envId: string) => {
    const removeLocally = () => {
      setList((prev) => prev.filter((e) => e.id !== envId));
      setGroups((prevGroups) =>
        prevGroups.map((g) => ({
          ...g,
          envelopeIds: g.envelopeIds.filter((id) => id !== envId),
        })),
      );
    };

    if (isDemo) {
      removeLocally();
      return;
    }

    try {
      await deleteEnvelopeMutation.mutateAsync(envId);
      removeLocally();
    } catch (err) {
      toast.add({
        title: 'Envelope could not be deleted',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    const removedIds = new Set(
      groups.find((g) => g.id === groupId)?.envelopeIds ?? [],
    );
    const removeLocally = () => {
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      setList((prev) => prev.filter((e) => !removedIds.has(e.id)));
    };

    if (isDemo) {
      removeLocally();
      return;
    }

    try {
      await deleteEnvelopeSetMutation.mutateAsync(groupId);
      removeLocally();
    } catch (err) {
      toast.add({
        title: 'Group could not be deleted',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Envelopes</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Allocate your budget across spending categories
          </p>
        </div>
        <AddEnvelopeDrawer
          groups={groups}
          onAdd={handleAddEnvelope}
          onAddGroup={handleAddGroup}
        />
      </div>

      {/* Summary */}
      <SummaryStrip list={list} />

      {/* View Tabs */}
      <div className="flex w-fit items-center gap-1 rounded-xl border bg-muted/40 p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              'rounded-lg px-4 py-1.5 text-xs font-medium transition-all cursor-pointer',
              tab === t.key
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── Envelopes tab ── */}
        {tab === 'envelopes' && (
          <motion.div
            key="envelopes"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1">
                {filterButtons.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      'rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                      filter === f.key
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80',
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="envelope-search"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 w-full text-xs sm:w-[160px]"
                />
                <div className="flex items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5">
                  {sizeOptions.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      title={s.label}
                      onClick={() => setSize(s.key)}
                      className={cn(
                        'flex items-center justify-center rounded-md p-1.5 transition-all cursor-pointer',
                        size === s.key
                          ? 'bg-card shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {s.icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <AnimatePresence mode="popLayout">
              {filtered.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center gap-3 rounded-2xl border bg-card py-16 text-center"
                >
                  <WalletIcon className="size-10 text-muted-foreground/30" />
                  <div>
                    <p className="text-sm font-medium">No envelopes found</p>
                    <p className="text-xs text-muted-foreground">
                      {search
                        ? `No results for "${search}"`
                        : 'Try a different filter'}
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="grid" className={cn('grid gap-4', gridCols)}>
                  {filtered.map((env, i) => (
                    <EnvelopeCard
                      key={env.id}
                      envelope={env}
                      index={i}
                      size={size}
                      onEdit={openEditEnvelope}
                      onDelete={handleDeleteEnvelope}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ── Groups tab ── */}
        {tab === 'groups' && (
          <motion.div
            key="groups"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <div className="mb-4 flex justify-end">
              <div className="flex items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5">
                {sizeOptions.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    title={s.label}
                    onClick={() => setSize(s.key)}
                    className={cn(
                      'flex items-center justify-center rounded-md p-1.5 transition-all cursor-pointer',
                      size === s.key
                        ? 'bg-card shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s.icon}
                  </button>
                ))}
              </div>
            </div>
            <EnvelopeGroupsSection
              groups={groups}
              allEnvelopes={list}
              size={size}
              onAddGroup={handleAddGroup}
              onEditGroup={handleEditGroup}
              onDeleteGroup={handleDeleteGroup}
              onEditEnvelope={openEditEnvelope}
              onDeleteEnvelope={handleDeleteEnvelope}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <EditEnvelopeDrawer
        envelope={editingEnvelope}
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        groups={groups}
        onSave={handleEditEnvelope}
      />
    </div>
  );
}

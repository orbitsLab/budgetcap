'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@budgetcap/ui/components/dialog';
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
import {
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { AnimatePresence, motion } from '@budgetcap/ui/motion';
import { useEffect, useState } from 'react';
import type { Envelope, EnvelopeColor, EnvelopeGroup } from '@/lib/seed';
import {
  type CardSize,
  ConfirmDeleteModal,
  EnvelopeCard,
} from './envelope-card';
import { colorMap, colorOptions } from './envelope-utils';

// ── Add Group Dialog Modal ────────────────────────────────────────────────────

export function AddGroupDialog({
  open: externalOpen,
  onOpenChange: externalOnOpenChange,
  onAddGroup,
  trigger,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAddGroup: (group: EnvelopeGroup) => void;
  trigger?: React.ReactElement;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = externalOnOpenChange || setInternalOpen;

  const [name, setName] = useState('');
  const [color, setColor] = useState<EnvelopeColor>('blue');

  const reset = () => {
    setName('');
    setColor('blue');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newGroup: EnvelopeGroup = {
      id: `grp-${Date.now()}`,
      name: name.trim(),
      color,
      envelopeIds: [],
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    };

    onAddGroup(newGroup);
    reset();
    setOpen(false);
  };

  const cfg = colorMap[color];

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="border-b px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-colors',
                cfg.bg,
                cfg.text,
              )}
            >
              <FolderIcon className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold">
                New Envelope Group
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                Create a group to organize related spending envelopes together.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="px-6 py-4">
          <form
            id="add-group-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="group-name" className="text-xs">
                Group Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="group-name"
                placeholder="e.g. Subscriptions & Bills"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                Theme Color <span className="text-rose-500">*</span>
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
          </form>
        </div>
        <DialogFooter className="flex-row justify-end gap-2 border-t bg-muted/20 px-6 py-4">
          <DialogClose
            render={
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            }
          />
          <Button
            type="submit"
            form="add-group-form"
            size="sm"
            className="gap-1.5"
          >
            <PlusIcon className="size-3.5" />
            Create Group
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Edit Group Dialog Modal ───────────────────────────────────────────────────

export function EditGroupDialog({
  group,
  open,
  onOpenChange,
  onSaveGroup,
}: {
  group: EnvelopeGroup;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveGroup: (group: EnvelopeGroup) => void;
}) {
  const [name, setName] = useState(group.name);
  const [color, setColor] = useState<EnvelopeColor>(group.color);

  useEffect(() => {
    setName(group.name);
    setColor(group.color);
  }, [group]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSaveGroup({
      ...group,
      name: name.trim(),
      color,
    });
    onOpenChange(false);
  };

  const cfg = colorMap[color];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="border-b px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-colors',
                cfg.bg,
                cfg.text,
              )}
            >
              <FolderIcon className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold">
                Edit Envelope Group
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                Update details for this envelope group.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="px-6 py-4">
          <form
            id="edit-group-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-name" className="text-xs">
                Group Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="edit-group-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                Theme Color <span className="text-rose-500">*</span>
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
          </form>
        </div>
        <DialogFooter className="flex-row justify-end gap-2 border-t bg-muted/20 px-6 py-4">
          <DialogClose
            render={
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            }
          />
          <Button
            type="submit"
            form="edit-group-form"
            size="sm"
            className="gap-1.5"
          >
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GroupCard({
  group,
  envelopes,
  size,
  onEditGroup,
  onDeleteGroup,
  onEditEnvelope,
  onDeleteEnvelope,
}: {
  group: EnvelopeGroup;
  envelopes: Envelope[];
  size: CardSize;
  onEditGroup?: (group: EnvelopeGroup) => void;
  onDeleteGroup?: (id: string) => void;
  onEditEnvelope?: (envelope: Envelope) => void;
  onDeleteEnvelope?: (id: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const cfg = colorMap[group.color];
  const totalBudgeted = envelopes.reduce((s, e) => s + e.budgeted, 0);
  const totalSpent = envelopes.reduce((s, e) => s + e.spent, 0);
  const pct =
    totalBudgeted > 0
      ? Math.min(Math.round((totalSpent / totalBudgeted) * 100), 100)
      : 0;
  const remaining = totalBudgeted - totalSpent;
  const isOver = totalSpent > totalBudgeted;

  const gridCols =
    size === 'sm'
      ? 'grid-cols-1 sm:grid-cols-2'
      : size === 'lg'
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'rounded-2xl border-2 bg-card/60 backdrop-blur-sm overflow-hidden transition-all shadow-xs',
          cfg.border,
        )}
      >
        <div className="flex w-full items-center justify-between px-5 py-4 bg-muted/10 border-b">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
          >
            <div
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-xl shadow-2xs',
                cfg.bg,
                cfg.text,
              )}
            >
              <FolderIcon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="font-bold text-sm text-foreground leading-tight">
                  {group.name}
                </p>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  {envelopes.length} envelopes
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <Progress
                  value={pct}
                  className={cn(
                    'h-1.5 flex-1 bg-muted/50 rounded-full',
                    isOver
                      ? '[&_[data-slot=progress-indicator]]:bg-rose-500'
                      : cfg.progress,
                  )}
                />
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground font-medium">
                  ${totalSpent.toLocaleString('en-US')} / $
                  {totalBudgeted.toLocaleString('en-US')}
                </span>
              </div>
            </div>
          </button>

          <div className="ml-4 flex shrink-0 items-center gap-1.5">
            <div className="flex flex-col items-end mr-1">
              <span
                className={cn(
                  'text-sm font-bold tabular-nums',
                  isOver
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400',
                )}
              >
                {isOver
                  ? `-$${Math.abs(remaining).toLocaleString('en-US')}`
                  : `$${remaining.toLocaleString('en-US')}`}
              </span>
              <span className="text-[10px] text-muted-foreground font-medium">
                {isOver ? 'over budget' : 'remaining'}
              </span>
            </div>

            {onEditGroup && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditOpen(true);
                }}
                title="Edit group"
              >
                <PencilIcon className="size-3.5" />
              </Button>
            )}

            {onDeleteGroup && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteOpen(true);
                }}
                title="Delete group"
              >
                <Trash2Icon className="size-3.5" />
              </Button>
            )}

            <button
              type="button"
              onClick={() => setOpen((p) => !p)}
              className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {open ? (
                <ChevronDownIcon className="size-4" />
              ) : (
                <ChevronRightIcon className="size-4" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className={cn('grid gap-3 px-5 pb-5 pt-4', gridCols)}>
                {envelopes.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center col-span-full italic">
                    No envelopes assigned to this group yet.
                  </p>
                ) : (
                  envelopes.map((env, i) => (
                    <EnvelopeCard
                      key={env.id}
                      envelope={env}
                      index={i}
                      size={size}
                      onEdit={onEditEnvelope}
                      onDelete={onDeleteEnvelope}
                    />
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {onEditGroup && (
        <EditGroupDialog
          group={group}
          open={editOpen}
          onOpenChange={setEditOpen}
          onSaveGroup={onEditGroup}
        />
      )}

      {onDeleteGroup && (
        <ConfirmDeleteModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={`Delete "${group.name}" group?`}
          description="Are you sure you want to delete this group? The envelopes in this group will remain intact."
          onConfirm={() => onDeleteGroup(group.id)}
        />
      )}
    </>
  );
}

export function EnvelopeGroupsSection({
  groups,
  allEnvelopes,
  size,
  onAddGroup,
  onEditGroup,
  onDeleteGroup,
  onEditEnvelope,
  onDeleteEnvelope,
}: {
  groups: EnvelopeGroup[];
  allEnvelopes: Envelope[];
  size: CardSize;
  onAddGroup: (g: EnvelopeGroup) => void;
  onEditGroup?: (g: EnvelopeGroup) => void;
  onDeleteGroup?: (id: string) => void;
  onEditEnvelope?: (e: Envelope) => void;
  onDeleteEnvelope?: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight">
            Envelope Groups
          </h2>
          <p className="text-xs text-muted-foreground">
            Collections of related spending categories
          </p>
        </div>
        <AddGroupDialog
          onAddGroup={onAddGroup}
          trigger={
            <Button size="sm" variant="outline" className="gap-1.5 text-xs">
              <PlusIcon className="size-3.5" />
              New Group
            </Button>
          }
        />
      </div>
      <div className="space-y-4">
        {groups.map((g) => {
          const envs = allEnvelopes.filter((e) => g.envelopeIds.includes(e.id));
          return (
            <GroupCard
              key={g.id}
              group={g}
              envelopes={envs}
              size={size}
              onEditGroup={onEditGroup}
              onDeleteGroup={onDeleteGroup}
              onEditEnvelope={onEditEnvelope}
              onDeleteEnvelope={onDeleteEnvelope}
            />
          );
        })}
      </div>
    </div>
  );
}

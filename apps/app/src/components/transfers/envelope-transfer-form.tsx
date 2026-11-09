'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { toast } from '@budgetcap/ui/components/toast';
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  Loader2,
} from '@budgetcap/ui/icons';
import { useState } from 'react';
import type { ServerEnvelope } from '@/hooks/use-server-budget';
import { useCreateTransaction } from '@/hooks/use-server-transactions';

interface EnvelopeTransferFormProps {
  envelopes: ServerEnvelope[];
}

export function EnvelopeTransferForm({ envelopes }: EnvelopeTransferFormProps) {
  const createTransferMutation = useCreateTransaction();
  const [sourceEnvId, setSourceEnvId] = useState('');
  const [destEnvId, setDestEnvId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);

  function validateTransfer(): {
    num: number;
    source: ServerEnvelope;
    dest: ServerEnvelope;
  } | null {
    const num = Number.parseFloat(transferAmount);
    if (!num || num <= 0) {
      toast.add({
        title: 'Invalid Amount',
        description: 'Please enter a valid transfer amount.',
      });
      return null;
    }
    if (!sourceEnvId || !destEnvId || sourceEnvId === destEnvId) {
      toast.add({
        title: 'Select distinct envelopes',
        description: 'Source and destination envelopes must be different.',
      });
      return null;
    }
    const source = envelopes.find((e) => e.id === sourceEnvId);
    const dest = envelopes.find((e) => e.id === destEnvId);
    if (!source || !dest) return null;

    if (Math.round(num * 100) > source.availablePaise) {
      toast.add({
        title: 'Insufficient envelope balance',
        description: `${source.name} only has ₹${(
          source.availablePaise / 100
        ).toLocaleString()} available.`,
      });
      return null;
    }

    return { num, source, dest };
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    const validated = validateTransfer();
    if (!validated) return;

    const { num, source, dest } = validated;
    setIsTransferring(true);
    try {
      await createTransferMutation.mutateAsync({
        type: 'TRANSFER',
        amountInPaise: Math.round(num * 100),
        envelopeId: source.id,
        toEnvelopeId: dest.id,
        date: new Date().toISOString(),
        notes: transferNote.trim() || undefined,
      });

      toast.add({
        title: 'Envelope Transfer Complete',
        description: `Moved ₹${num.toLocaleString()} from ${source.name} to ${dest.name}.`,
      });

      setTransferAmount('');
      setTransferNote('');
    } catch (err: unknown) {
      toast.add({
        title: 'Transfer failed',
        description:
          err instanceof Error
            ? err.message
            : 'Could not reallocate envelope funds.',
      });
    } finally {
      setIsTransferring(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="size-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 mb-2">
          <ArrowLeftRightIcon className="size-5" />
        </div>
        <CardTitle className="text-lg">Goodbudget Envelope Transfer</CardTitle>
        <CardDescription>
          Reallocate money from one envelope to another to cover unexpected
          overspending.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleTransfer} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="space-y-1.5">
              <Label>From Envelope (Source)</Label>
              <Select
                value={sourceEnvId}
                onValueChange={(val) => setSourceEnvId(val || '')}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Source Envelope" />
                </SelectTrigger>
                <SelectContent>
                  {envelopes.map((env) => (
                    <SelectItem key={env.id} value={env.id} className="text-xs">
                      {env.name} (₹
                      {(env.availablePaise / 100).toLocaleString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>To Envelope (Destination)</Label>
              <Select
                value={destEnvId}
                onValueChange={(val) => setDestEnvId(val || '')}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Destination Envelope" />
                </SelectTrigger>
                <SelectContent>
                  {envelopes.map((env) => (
                    <SelectItem key={env.id} value={env.id} className="text-xs">
                      {env.name} (₹
                      {(env.availablePaise / 100).toLocaleString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-amount">Amount to Transfer</Label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-sm font-bold text-muted-foreground">
                ₹
              </span>
              <Input
                id="transfer-amount"
                type="number"
                placeholder="0.00"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                className="pl-8 text-base font-semibold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-note">Reason / Note (Optional)</Label>
            <Input
              id="transfer-note"
              placeholder="e.g. Cover dinner overrun"
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
            />
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={isTransferring}
              className="gap-2 bg-violet-600 hover:bg-violet-700 text-white"
            >
              {isTransferring ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Moving…
                </>
              ) : (
                <>
                  <ArrowRightIcon className="size-4" /> Move Funds
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

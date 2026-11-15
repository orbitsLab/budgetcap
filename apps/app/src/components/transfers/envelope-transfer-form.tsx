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
import { NumberInput } from '@budgetcap/ui/components/number-input';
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
import { formatCurrency } from '@/lib/currency';

export function EnvelopeTransferForm({
  envelopes,
}: {
  envelopes: ServerEnvelope[];
}) {
  const createTransfer = useCreateTransaction();
  const [sourceId, setSourceId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const majorAmount = Number.parseFloat(amount);

    if (!majorAmount || majorAmount <= 0) {
      toast.add({
        title: 'Enter a valid amount',
        description: 'The transfer amount must be greater than zero.',
      });
      return;
    }
    if (!sourceId || !destinationId || sourceId === destinationId) {
      toast.add({
        title: 'Select two different envelopes',
        description: 'The source and destination must be different.',
      });
      return;
    }

    const source = envelopes.find((envelope) => envelope.id === sourceId);
    const destination = envelopes.find(
      (envelope) => envelope.id === destinationId,
    );
    if (!source || !destination) return;

    const amountInPaise = Math.round(majorAmount * 100);
    if (amountInPaise > source.availablePaise) {
      toast.add({
        title: 'Not enough available in the source envelope',
        description: `${source.name} has ${formatCurrency(source.availablePaise)} available.`,
      });
      return;
    }

    createTransfer.mutate(
      {
        type: 'TRANSFER',
        amountInPaise,
        envelopeId: source.id,
        toEnvelopeId: destination.id,
        date: new Date().toISOString(),
        notes: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.add({
            title: 'Transfer complete',
            description: `Moved ${formatCurrency(amountInPaise)} from ${source.name} to ${destination.name}.`,
          });
          setAmount('');
          setNote('');
        },
        onError: (error) => {
          toast.add({
            title: 'Transfer failed',
            description:
              error instanceof Error ? error.message : 'Please try again.',
          });
        },
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-muted">
          <ArrowLeftRightIcon className="size-5 text-muted-foreground" />
        </div>
        <CardTitle className="text-base font-medium">
          Move money between envelopes
        </CardTitle>
        <CardDescription>
          Reallocate funds when one envelope needs more than another.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[1fr_auto_1fr]">
            <div className="space-y-1.5">
              <Label htmlFor="transfer-source">From</Label>
              <Select
                value={sourceId}
                onValueChange={(value) => setSourceId(value ?? '')}
                items={envelopes.map((envelope) => ({
                  value: envelope.id,
                  label: envelope.name,
                }))}
              >
                <SelectTrigger id="transfer-source" className="w-full">
                  <SelectValue placeholder="Source envelope" />
                </SelectTrigger>
                <SelectContent>
                  {envelopes.map((envelope) => (
                    <SelectItem key={envelope.id} value={envelope.id}>
                      {envelope.name} ({formatCurrency(envelope.availablePaise)}
                      )
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <ArrowRightIcon className="mt-7 hidden size-4 text-muted-foreground sm:block" />

            <div className="space-y-1.5">
              <Label htmlFor="transfer-destination">To</Label>
              <Select
                value={destinationId}
                onValueChange={(value) => setDestinationId(value ?? '')}
                items={envelopes.map((envelope) => ({
                  value: envelope.id,
                  label: envelope.name,
                }))}
              >
                <SelectTrigger id="transfer-destination" className="w-full">
                  <SelectValue placeholder="Destination envelope" />
                </SelectTrigger>
                <SelectContent>
                  {envelopes.map((envelope) => (
                    <SelectItem key={envelope.id} value={envelope.id}>
                      {envelope.name} ({formatCurrency(envelope.availablePaise)}
                      )
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-amount">Amount (₹)</Label>
            <NumberInput
              id="transfer-amount"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-note">Reason (optional)</Label>
            <Input
              id="transfer-note"
              placeholder="Cover a dinner overrun…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={createTransfer.isPending}>
              {createTransfer.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Moving…
                </>
              ) : (
                <>
                  <ArrowRightIcon className="size-4" />
                  Move funds
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

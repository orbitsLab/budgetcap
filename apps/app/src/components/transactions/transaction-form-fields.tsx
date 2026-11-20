'use client';

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from '@budgetcap/ui/components/autocomplete';
import { DatePicker } from '@budgetcap/ui/components/date-picker';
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
import { currencySymbol, getLocale } from '@/lib/currency';

export interface TransactionFormValues {
  amount: string;
  payee: string;
  accountId: string;
  envelopeId: string;
  date: string;
  notes: string;
}

export interface TransactionSelectItem {
  value: string;
  label: string;
}

/**
 * Amount, payee, account, envelope, date and notes inputs shared by the log
 * and edit transaction forms. Passing `suggestions` switches the payee input
 * to an autocomplete.
 */
export function TransactionFormFields({
  idPrefix,
  values,
  onChange,
  onPayeeChange,
  payeeLabel,
  payeePlaceholder,
  suggestions,
  accountItems,
  envelopeItems,
  showRouting = true,
  showEnvelope = true,
  envelopeHint,
  autoFocus = false,
}: {
  idPrefix: string;
  values: TransactionFormValues;
  onChange: (patch: Partial<TransactionFormValues>) => void;
  onPayeeChange?: (value: string) => void;
  payeeLabel: string;
  payeePlaceholder?: string;
  suggestions?: string[];
  accountItems: TransactionSelectItem[];
  envelopeItems: TransactionSelectItem[];
  /** Hides the account and envelope selects; transfers keep their endpoints. */
  showRouting?: boolean;
  showEnvelope?: boolean;
  envelopeHint?: React.ReactNode;
  autoFocus?: boolean;
}) {
  const payeeId = `${idPrefix}-payee`;
  const changePayee =
    onPayeeChange ?? ((value: string) => onChange({ payee: value }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-amount`}>
            Amount ({currencySymbol()})
          </Label>
          <NumberInput
            id={`${idPrefix}-amount`}
            autoFocus={autoFocus}
            placeholder="0.00"
            value={values.amount}
            onChange={(e) => onChange({ amount: e.target.value })}
            required
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor={payeeId}>{payeeLabel}</Label>
          {suggestions ? (
            <Autocomplete
              items={suggestions}
              value={values.payee}
              onValueChange={changePayee}
              openOnInputClick
            >
              <AutocompleteInput
                id={payeeId}
                placeholder={payeePlaceholder}
                autoComplete="off"
                required
              />
              <AutocompleteContent>
                <AutocompleteList>
                  {(suggestion: string) => (
                    <AutocompleteItem key={suggestion} value={suggestion}>
                      {suggestion}
                    </AutocompleteItem>
                  )}
                </AutocompleteList>
              </AutocompleteContent>
            </Autocomplete>
          ) : (
            <Input
              id={payeeId}
              placeholder={payeePlaceholder}
              value={values.payee}
              onChange={(e) => changePayee(e.target.value)}
              autoComplete="off"
            />
          )}
        </div>
      </div>

      {showRouting && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={`${idPrefix}-account`}>Account</Label>
            <Select
              value={values.accountId}
              items={accountItems}
              onValueChange={(value) => onChange({ accountId: value ?? '' })}
            >
              <SelectTrigger id={`${idPrefix}-account`} className="w-full">
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {accountItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {showEnvelope && (
            <div className="grid gap-2">
              <Label htmlFor={`${idPrefix}-envelope`}>Envelope</Label>
              <Select
                value={values.envelopeId}
                items={envelopeItems}
                onValueChange={(value) => onChange({ envelopeId: value ?? '' })}
              >
                <SelectTrigger
                  id={`${idPrefix}-envelope`}
                  className="w-full"
                  aria-describedby={
                    envelopeHint ? `${idPrefix}-envelope-hint` : undefined
                  }
                >
                  <SelectValue placeholder="Choose envelope" />
                </SelectTrigger>
                <SelectContent>
                  {envelopeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {envelopeHint && (
                <p
                  id={`${idPrefix}-envelope-hint`}
                  className="text-xs text-muted-foreground"
                >
                  {envelopeHint}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-date`}>Date</Label>
          <DatePicker
            locale={getLocale()}
            id={`${idPrefix}-date`}
            value={values.date}
            onChange={(date) => onChange({ date })}
            clearable={false}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-notes`}>Notes (optional)</Label>
          <Input
            id={`${idPrefix}-notes`}
            placeholder="Extra context…"
            value={values.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            autoComplete="off"
          />
        </div>
      </div>
    </div>
  );
}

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
import { Switch } from '@budgetcap/ui/components/switch';
import { CheckIcon } from '@budgetcap/ui/icons';
import { useEffect, useState } from 'react';
import {
  getActiveCurrency,
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
  setActiveCurrency,
} from '@/lib/currency';

export default function SettingsPage() {
  const [currency, setCurrency] = useState<SupportedCurrency>('INR');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setCurrency(getActiveCurrency());
  }, []);

  const handleCurrencyChange = (newCurrency: SupportedCurrency) => {
    setCurrency(newCurrency);
    setActiveCurrency(newCurrency);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 pt-0 max-w-4xl">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Settings & Preferences
        </h1>
        <p className="text-muted-foreground text-sm">
          Customize your experience, currency preferences, and household
          settings.
        </p>
      </div>

      <div className="grid gap-6">
        {/* Currency & Formatting */}
        <Card>
          <CardHeader>
            <CardTitle>Display Currency</CardTitle>
            <CardDescription>
              Select your preferred primary currency for balances, allocations,
              and charts across all screens.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <Label
                  htmlFor="currency-select"
                  className="text-base font-medium"
                >
                  Primary Currency
                </Label>
                <p className="text-xs text-muted-foreground">
                  Amounts will automatically format using the appropriate
                  currency symbol and regional separators.
                </p>
              </div>
              <div className="w-[200px]">
                <Select
                  value={currency}
                  onValueChange={(val) =>
                    handleCurrencyChange(val as SupportedCurrency)
                  }
                >
                  <SelectTrigger id="currency-select">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        <span className="font-semibold mr-1.5">{c.symbol}</span>{' '}
                        {c.name} ({c.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {savedSuccess && (
              <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium pt-2">
                <CheckIcon className="h-4 w-4" /> Currency preference updated
                successfully.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              Update your personal account credentials and email notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Display Name</Label>
              <Input id="name" defaultValue="John Doe" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                defaultValue="john.doe@example.com"
              />
            </div>
            <Button className="w-fit">Save Changes</Button>
          </CardContent>
        </Card>

        {/* Security & Password */}
        <Card>
          <CardHeader>
            <CardTitle>Security</CardTitle>
            <CardDescription>
              Manage your authentication password and 2FA credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="current-pw">Current Password</Label>
              <Input id="current-pw" type="password" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-pw">New Password</Label>
              <Input id="new-pw" type="password" />
            </div>
            <Button variant="outline" className="w-fit">
              Update Password
            </Button>
          </CardContent>
        </Card>

        {/* Notifications Preference */}
        <Card>
          <CardHeader>
            <CardTitle>Email & Push Preferences</CardTitle>
            <CardDescription>
              Control when you receive budget threshold warnings and weekly
              summaries.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Envelope Overspend Alerts</Label>
                <p className="text-xs text-muted-foreground">
                  Alert immediately when an envelope exceeds 90% allocation.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Weekly Budget Summary</Label>
                <p className="text-xs text-muted-foreground">
                  Digest sent every Sunday morning with spending health score.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

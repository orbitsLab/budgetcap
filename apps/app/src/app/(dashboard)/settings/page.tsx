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
import { toast } from '@budgetcap/ui/components/toast';
import { CheckIcon } from '@budgetcap/ui/icons';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { syncSessionProfile } from '@/actions/auth';
import { api } from '@/lib/api';
import {
  clearAuthSession,
  getStoredUser,
  updateStoredUser,
} from '@/lib/auth-client';
import {
  getActiveCurrency,
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
  setActiveCurrency,
} from '@/lib/currency';

export default function SettingsPage() {
  const [currency, setCurrency] = useState<SupportedCurrency>('INR');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    setCurrency(getActiveCurrency());
  }, []);

  useEffect(() => {
    function syncUser() {
      const user = getStoredUser();
      if (!user) return;
      setName(user.name ?? '');
      setEmail(user.email);
    }

    syncUser();
    window.addEventListener('budgetcap_auth_change', syncUser);
    window.addEventListener('storage', syncUser);

    return () => {
      window.removeEventListener('budgetcap_auth_change', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    setIsSavingProfile(true);
    try {
      const updated = await api.patch<{
        id: string;
        name: string | null;
        email: string;
      }>('/api/users/me', { name: name.trim(), email: email.trim() });

      updateStoredUser(updated);
      await syncSessionProfile(updated.name ?? '', updated.email).catch(
        () => {},
      );
      toast.add({ title: 'Profile updated' });
    } catch (err) {
      toast.add({
        title: 'Profile update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      toast.add({
        title: 'Check the password fields',
        description: 'New password must be at least 6 characters.',
      });
      return;
    }

    setIsSavingPassword(true);
    try {
      await api.patch('/api/users/me/password', {
        currentPassword,
        newPassword,
      });

      toast.add({
        title: 'Password updated',
        description: 'Sign in again with your new password.',
      });
      clearAuthSession();
      await signOut({ callbackUrl: '/login' });
    } catch (err) {
      toast.add({
        title: 'Password update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setIsSavingPassword(false);
    }
  }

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
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Display Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="w-fit"
                disabled={isSavingProfile}
              >
                {isSavingProfile ? 'Saving…' : 'Save Changes'}
              </Button>
            </form>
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
            <form onSubmit={handlePasswordSave} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="current-pw">Current Password</Label>
                <Input
                  id="current-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-pw">New Password</Label>
                <Input
                  id="new-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                className="w-fit"
                disabled={isSavingPassword}
              >
                {isSavingPassword ? 'Updating…' : 'Update Password'}
              </Button>
            </form>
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

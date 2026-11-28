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
import { toast } from '@budgetcap/ui/components/toast';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { syncSessionProfile } from '@/actions/auth';
import { PageHeader } from '@/components/page-header';
import { HouseholdSettings } from '@/components/settings/household-settings';
import { api } from '@/lib/api';
import {
  clearAuthSession,
  getStoredUser,
  updateStoredUser,
} from '@/lib/auth-client';

export default function SettingsPageClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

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
        description: 'The new password must be at least 6 characters.',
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
      await signOut({ callbackUrl: '/auth/signin' });
    } catch (err) {
      toast.add({
        title: 'Password update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setIsSavingPassword(false);
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Settings"
        description="Your profile, household and sign-in credentials."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Profile</CardTitle>
          <CardDescription>
            The name and email shown across BudgetCap.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="profile-name">Display name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <Button type="submit" disabled={isSavingProfile}>
              {isSavingProfile ? 'Saving…' : 'Save changes'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <HouseholdSettings />

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Password</CardTitle>
          <CardDescription>
            Changing the password signs out every active session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSave} className="space-y-4">
            {/* Lets password managers pair the new password with the account. */}
            <input
              type="email"
              name="username"
              value={email}
              autoComplete="username"
              readOnly
              hidden
            />
            <div className="grid gap-2">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                maxLength={32}
                required
              />
              <p className="text-xs text-muted-foreground">
                6 to 32 characters.
              </p>
            </div>
            <Button
              type="submit"
              variant="outline"
              className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              disabled={isSavingPassword}
            >
              {isSavingPassword ? 'Updating…' : 'Update password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

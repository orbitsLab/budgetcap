// Client-side authentication helpers for the BudgetCap NestJS server.
// API tokens live in the encrypted NextAuth cookie; only display data is cached here.

export const CURRENT_USER_STORAGE_KEY = 'budgetcap_current_user';
export const ACTIVE_HOUSEHOLD_STORAGE_KEY = 'budgetcap_active_household';
export const DEMO_STORAGE_KEY = 'budgetcap_is_demo';
export const ONBOARDING_COMPLETED_KEY = 'budgetcap_onboarding_completed';

export interface ServerUser {
  id: string;
  name: string | null;
  email: string;
}

export interface SessionProfile {
  user: ServerUser;
  householdId: string | null;
}

/**
 * Check whether the current session is running in Demo Mode
 */
export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  const user = getStoredUser();
  if (user && user.email !== 'demo@budgetcap.dev') {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    return false;
  }
  return localStorage.getItem(DEMO_STORAGE_KEY) === 'true';
}

/**
 * Enable or disable Demo Mode
 */
export function setDemoMode(isDemo: boolean): void {
  if (typeof window === 'undefined') return;
  if (isDemo) {
    localStorage.setItem(DEMO_STORAGE_KEY, 'true');
    // Mirrored as a cookie so the Edge middleware can route demo sessions.
    document.cookie =
      'budgetcap_demo=true; path=/; max-age=2592000; samesite=lax';
  } else {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    document.cookie = 'budgetcap_demo=; path=/; max-age=0; samesite=lax';
  }
}

/**
 * Check whether the active user has completed the onboarding flow
 */
export function hasCompletedOnboarding(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true';
}

/**
 * Set the onboarding completed status
 */
export function setOnboardingCompleted(completed = true): void {
  if (typeof window === 'undefined') return;
  if (completed) {
    localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
  } else {
    localStorage.removeItem(ONBOARDING_COMPLETED_KEY);
  }
}

/**
 * Log in as the pre-configured Demo User with full mock fintech data
 */
export function loginAsDemoUser(): void {
  if (typeof window === 'undefined') return;
  saveSessionProfile({
    user: {
      id: 'usr_demo_fintech',
      name: 'Demo Explorer',
      email: 'demo@budgetcap.dev',
    },
    householdId: 'household-demo-fintech',
  });
  setDemoMode(true);
  setOnboardingCompleted(true);
}

/**
 * Cache the non-sensitive session profile the UI renders from.
 */
export function saveSessionProfile({
  user,
  householdId,
}: SessionProfile): void {
  if (typeof window === 'undefined') return;

  // Remove credentials written by the previous localStorage-based client.
  localStorage.removeItem('budgetcap_token');
  localStorage.removeItem('budgetcap_refresh_token');
  localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
  if (householdId) {
    localStorage.setItem(ACTIVE_HOUSEHOLD_STORAGE_KEY, householdId);
  } else {
    localStorage.removeItem(ACTIVE_HOUSEHOLD_STORAGE_KEY);
  }

  window.dispatchEvent(new Event('budgetcap_auth_change'));
}

/**
 * Update the cached user profile without touching the stored tokens.
 */
export function updateStoredUser(user: ServerUser): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('budgetcap_auth_change'));
}

/**
 * Clear stored auth session
 */
export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;

  localStorage.removeItem('budgetcap_token');
  localStorage.removeItem('budgetcap_refresh_token');
  localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
  localStorage.removeItem(ACTIVE_HOUSEHOLD_STORAGE_KEY);
  setDemoMode(false);
  localStorage.removeItem(ONBOARDING_COMPLETED_KEY);

  window.dispatchEvent(new Event('budgetcap_auth_change'));
}

/**
 * Retrieve the active household ID (from the cached session or null)
 */
export function getActiveHouseholdId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACTIVE_HOUSEHOLD_STORAGE_KEY);
}

/**
 * Retrieve current user cached profile
 */
export function getStoredUser(): ServerUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ServerUser;
  } catch {
    return null;
  }
}

// Client-side authentication helpers for BudgetCap NestJS Server connection

import { clearAuthToken, setAuthToken } from './api';

export const REFRESH_TOKEN_STORAGE_KEY = 'budgetcap_refresh_token';
export const CURRENT_USER_STORAGE_KEY = 'budgetcap_current_user';
export const ACTIVE_HOUSEHOLD_STORAGE_KEY = 'budgetcap_active_household';
export const DEMO_STORAGE_KEY = 'budgetcap_is_demo';
export const ONBOARDING_COMPLETED_KEY = 'budgetcap_onboarding_completed';

export interface ServerUser {
  id: string;
  name: string | null;
  email: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: ServerUser;
  householdId: string;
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
  } else {
    localStorage.removeItem(DEMO_STORAGE_KEY);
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
  saveAuthSession({
    accessToken: 'demo_jwt_access_token',
    refreshToken: 'demo_jwt_refresh_token',
    expiresIn: 86400 * 30,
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
 * Save auth session from NestJS server to browser storage
 */
export function saveAuthSession(data: LoginResponse): void {
  if (typeof window === 'undefined') return;

  setAuthToken(data.accessToken);
  localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, data.refreshToken);
  localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(data.user));
  localStorage.setItem(ACTIVE_HOUSEHOLD_STORAGE_KEY, data.householdId);

  window.dispatchEvent(new Event('budgetcap_auth_change'));
}

/**
 * Clear stored auth session
 */
export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;

  clearAuthToken();
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
  localStorage.removeItem(ACTIVE_HOUSEHOLD_STORAGE_KEY);
  localStorage.removeItem(DEMO_STORAGE_KEY);
  localStorage.removeItem(ONBOARDING_COMPLETED_KEY);

  window.dispatchEvent(new Event('budgetcap_auth_change'));
}

/**
 * Retrieve the active household ID (from server session or null)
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

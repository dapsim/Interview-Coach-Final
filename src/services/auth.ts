// Netlify Identity (GoTrue) auth client
// Uses the GoTrue API directly for a clean, custom UI experience

export interface AuthUser {
  id: string;
  email: string;
  token: string;
  tier: 'trial' | 'paid';
  subscriptionStatus: string;
}

// The identity URL — in production this is /.netlify/identity, but for API calls
// we need the full URL. In dev with Netlify CLI, it's http://localhost:8888/.netlify/identity
function getIdentityUrl(): string {
  // In production on Netlify, use the site URL
  const host = window.location.origin;
  return `${host}/.netlify/identity`;
}

export async function signUp(email: string, password: string): Promise<AuthUser> {
  const url = getIdentityUrl();
  const response = await fetch(`${url}/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.msg || err.error_description || 'Sign up failed');
  }

  const data = await response.json();

  // Auto-login after signup (GoTrue returns access_token if email confirmation is disabled)
  if (data.access_token) {
    return {
      id: data.user.id,
      email: data.user.email,
      token: data.access_token,
      tier: 'trial',
      subscriptionStatus: 'none',
    };
  }

  // If email confirmation is required, return a special state
  throw new Error('Please check your email to confirm your account before signing in.');
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const url = getIdentityUrl();
  const response = await fetch(`${url}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, grant_type: 'password' }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.msg || err.error_description || 'Sign in failed');
  }

  const data = await response.json();

  // Fetch the user's access tier
  const accessResponse = await fetch('/.netlify/functions/check-access', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.access_token}`,
    },
  });

  let tier: 'trial' | 'paid' = 'trial';
  let subscriptionStatus = 'none';

  if (accessResponse.ok) {
    const accessData = await accessResponse.json();
    tier = accessData.tier === 'paid' ? 'paid' : 'trial';
    subscriptionStatus = accessData.subscriptionStatus || 'none';
  }

  return {
    id: data.user.id,
    email: data.user.email,
    token: data.access_token,
    tier,
    subscriptionStatus,
  };
}

export async function signOut(): Promise<void> {
  // GoTrue is stateless on the client — just clear stored token
  // Nothing to call server-side
}

export async function refreshAccess(user: AuthUser): Promise<AuthUser> {
  // Re-check subscription status
  try {
    const response = await fetch('/.netlify/functions/check-access', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      return {
        ...user,
        tier: data.tier === 'paid' ? 'paid' : 'trial',
        subscriptionStatus: data.subscriptionStatus || 'none',
      };
    }
  } catch (err) {
    console.error('Failed to refresh access:', err);
  }

  return user;
}

// Local storage helpers for session persistence
const STORAGE_KEY = 'interview-coach-auth';

export function saveAuthUser(user: AuthUser): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function loadAuthUser(): AuthUser | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {}
  return null;
}

export function clearAuthUser(): void {
  localStorage.removeItem(STORAGE_KEY);
}

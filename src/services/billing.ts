// Stripe billing client — initiates checkout for subscription upgrade

import { AuthUser } from './auth';

export async function createCheckoutSession(user: AuthUser): Promise<string> {
  const response = await fetch('/.netlify/functions/create-checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userEmail: user.email,
      userId: user.id,
      origin: window.location.origin,
    }),
  });

  if (!response.ok) {
    let errorDetail = 'Failed to start checkout.';
    try {
      const errData = await response.json();
      errorDetail = errData.error || errData.details || errorDetail;
    } catch {}
    throw new Error(errorDetail);
  }

  const data = await response.json();
  return data.url;
}

// Check if we just returned from a successful upgrade
export function checkUpgradeRedirect(): 'success' | 'cancelled' | null {
  const params = new URLSearchParams(window.location.search);
  if (params.get('upgrade') === 'success') return 'success';
  if (params.get('upgrade') === 'cancelled') return 'cancelled';
  return null;
}

// Clean up the URL after processing the redirect
export function clearUpgradeRedirect(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete('upgrade');
  window.history.replaceState({}, '', url.toString());
}

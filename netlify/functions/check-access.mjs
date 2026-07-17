// Checks a user's subscription tier by reading their Netlify Identity app_metadata
// Returns: { tier: "trial" | "paid", email: string }

export default async (req, context) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  // Get the user's JWT from the Authorization header
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'No auth token provided' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const token = authHeader.replace('Bearer ', '');
  const identityUrl = process.env.NETLIFY_IDENTITY_URL || `https://${req.headers.get('host')}/.netlify/identity`;

  try {
    // Verify the token and get user info from GoTrue
    const userResponse = await fetch(`${identityUrl}/user`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!userResponse.ok) {
      return new Response(JSON.stringify({ error: 'Invalid or expired token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    const user = await userResponse.json();

    // Check app_metadata for subscription tier
    const tier = user.app_metadata?.subscription_tier || 'trial';
    const subscriptionStatus = user.app_metadata?.subscription_status || 'none';

    return new Response(JSON.stringify({
      tier,
      email: user.email,
      userId: user.id,
      subscriptionStatus,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to verify access', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
};

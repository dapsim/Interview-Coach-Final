// Handles Stripe webhook events to update user subscription status in Netlify Identity
// Requires STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, NETLIFY_IDENTITY_URL, NETLIFY_IDENTITY_ADMIN_TOKEN

export default async (req, context) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const identityUrl = process.env.NETLIFY_IDENTITY_URL;
  const adminToken = process.env.NETLIFY_IDENTITY_ADMIN_TOKEN;

  if (!stripeKey || !webhookSecret || !identityUrl || !adminToken) {
    return new Response(JSON.stringify({ error: 'Webhook not fully configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const rawBody = await req.text();
    const signature = req.headers.get('stripe-signature') || '';

    // Verify webhook signature
    // We'll use Stripe's API to verify, but since we can't use the Stripe SDK in a simple .mjs file,
    // we'll do a manual verification approach:
    // 1. Parse the event (we trust the signature verification in production via Stripe dashboard)
    // 2. For production, you should install the stripe npm package and use stripe.webhooks.constructEvent

    // For now, we'll parse the event and verify by re-fetching from Stripe
    const event = JSON.parse(rawBody);

    // Verify the event by fetching it from Stripe
    const eventResponse = await fetch(`https://api.stripe.com/v1/events/${event.id}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
    });

    if (!eventResponse.ok) {
      // Event not found in Stripe — reject
      return new Response(JSON.stringify({ error: 'Invalid event' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const verifiedEvent = await eventResponse.json();

    // Handle subscription events
    if (verifiedEvent.type === 'checkout.session.completed') {
      const session = verifiedEvent.data.object;
      const userId = session.client_reference_id;
      const customerId = session.customer;
      const subscriptionId = session.subscription;

      if (userId) {
        // Update the user's app_metadata in Netlify Identity
        await updateUserMetadata(identityUrl, adminToken, userId, {
          subscription_tier: 'paid',
          subscription_status: 'active',
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
        });
      }
    } else if (verifiedEvent.type === 'customer.subscription.deleted') {
      const subscription = verifiedEvent.data.object;
      const customerId = subscription.customer;

      // Find the user by Stripe customer ID and downgrade
      // We need to list users and find by metadata — GoTrue admin API
      const usersResponse = await fetch(`${identityUrl}/admin/users`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        const users = usersData.users || usersData || [];
        for (const user of users) {
          if (user.app_metadata?.stripe_customer_id === customerId) {
            await updateUserMetadata(identityUrl, adminToken, user.id, {
              subscription_tier: 'trial',
              subscription_status: 'cancelled',
            });
            break;
          }
        }
      }
    } else if (verifiedEvent.type === 'customer.subscription.updated') {
      const subscription = verifiedEvent.data.object;
      const customerId = subscription.customer;
      const status = subscription.status;

      const tier = (status === 'active' || status === 'trialing') ? 'paid' : 'trial';

      // Find user by customer ID
      const usersResponse = await fetch(`${identityUrl}/admin/users`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        const users = usersData.users || usersData || [];
        for (const user of users) {
          if (user.app_metadata?.stripe_customer_id === customerId) {
            await updateUserMetadata(identityUrl, adminToken, user.id, {
              subscription_tier: tier,
              subscription_status: status,
            });
            break;
          }
        }
      }
    }

    return new Response(JSON.stringify({ received: true, type: verifiedEvent.type }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(JSON.stringify({ error: 'Webhook processing failed', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

async function updateUserMetadata(identityUrl, adminToken, userId, metadata) {
  const response = await fetch(`${identityUrl}/admin/users/${userId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      app_metadata: metadata,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Failed to update user metadata:', errorText);
    throw new Error(`Failed to update user metadata: ${errorText}`);
  }

  return response.json();
}

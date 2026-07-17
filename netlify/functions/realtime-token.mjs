// Netlify serverless function
// Creates an ephemeral OpenAI Realtime session token
// The permanent OPENAI_API_KEY stays in the server environment and is never sent to the browser

export default async (req, context) => {
  // Handle CORS preflight (OPTIONS request)
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  // Enforce POST method
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  // Get and validate the permanent API key
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Server configuration error: Missing API Key' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  try {
    // Call OpenAI API to create an ephemeral session token
    const openAiResponse = await fetch('https://api.openai.com/v1/realtime/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-realtime-preview-2024-12-17',
        voice: 'alloy'
      }),
    });

    if (!openAiResponse.ok) {
      const errorText = await openAiResponse.text();
      return new Response(JSON.stringify({ 
        error: 'Failed to create OpenAI session', 
        details: errorText 
      }), {
        status: openAiResponse.status,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    const sessionData = await openAiResponse.json();

    // Verify token is in the expected path
    const token = sessionData.client_secret?.value;
    if (!token) {
      return new Response(JSON.stringify({ error: 'Token missing in OpenAI response' }), {
        status: 502,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // OpenAI Realtime session tokens generally expire in 60 seconds (or as specified by response client_secret.expires_at)
    const expiresAtSec = sessionData.client_secret?.expires_at;
    const expiresAt = expiresAtSec 
      ? new Date(expiresAtSec * 1000).toISOString() 
      : new Date(Date.now() + 60000).toISOString();

    return new Response(JSON.stringify({ token, expiresAt }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });

  } catch (error) {
    return new Response(JSON.stringify({ 
      error: 'Internal Server Error', 
      details: error.message 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
};

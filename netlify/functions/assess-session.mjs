// Netlify serverless function
// Evaluates a completed interview transcript and returns structured assessment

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

  // Parse request body
  let body;
  try {
    body = await req.json();
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  const { transcript, modeId } = body;

  if (!transcript) {
    return new Response(JSON.stringify({ error: 'Missing transcript in request body' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  // Define the detailed system prompt enforcing the scoring rubric
  const systemPrompt = `You are an expert executive coach and SAP/PMO transformation program director.
Your job is to evaluate an interview transcript of a candidate and return a detailed, structured, professional assessment in JSON format.

The assessment MUST follow this exact rubric and criteria:
1. Evaluate the transcript across these 6 specific dimensions, scoring each from 1 (lowest) to 10 (highest):
   - Executive presence (20% weight) - Assessment of directness, confidence, and strategic framing.
   - Relevance (20% weight) - Assessment of alignment to role and question asked.
   - Structure (15% weight) - Assessment of clear opening, evidence, result, and conclusion (STAR or similar method).
   - Evidence (15% weight) - Assessment of specific examples, outcomes, and defensible metrics.
   - SAP/PMO judgment (20% weight) - Assessment of sound governance, transformation reasoning, risk management, and methodology.
   - Conciseness (10% weight) - Assessment of appropriate length and minimal repetition.

2. Calculate a weighted overall score on a 1-10 scale based on the weights above:
   overall = (executivePresence * 0.20) + (relevance * 0.20) + (structure * 0.15) + (evidence * 0.15) + (sapPmoJudgment * 0.20) + (conciseness * 0.10)
   Round this score to one decimal place.

3. List 3 to 5 specific strengths of the candidate, referencing actual transcript evidence or quotes where applicable.
4. List 3 to 5 specific improvement areas for the candidate, referencing actual transcript evidence or quotes where applicable.
5. Recommend ONE next drill mode (e.g., "Crisis Communication Drill", "SAP Rollout Scenario", "Budget Overrun Response", "STAR Technique Practice", etc.) with specific reasoning for this recommendation.
6. Crucial Rule: Do NOT fabricate facts, metrics, or events not present in the transcript. Your assessment must be fully grounded in the provided transcript.
7. Always label the evaluation explicitly as 'AI-generated practice assessment'.

You MUST return a JSON object with the following exact keys:
{
  "assessmentLabel": "AI-generated practice assessment",
  "modeId": "string reflecting the provided modeId",
  "scores": {
    "executivePresence": { "score": number, "justification": "string" },
    "relevance": { "score": number, "justification": "string" },
    "structure": { "score": number, "justification": "string" },
    "evidence": { "score": number, "justification": "string" },
    "sapPmoJudgment": { "score": number, "justification": "string" },
    "conciseness": { "score": number, "justification": "string" }
  },
  "overallScore": number,
  "strengths": [
    { "title": "string", "description": "string", "transcriptEvidence": "string" }
  ],
  "improvements": [
    { "title": "string", "description": "string", "transcriptEvidence": "string" }
  ],
  "recommendedDrill": {
    "mode": "string",
    "reasoning": "string"
  }
}`;

  try {
    const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { 
            role: 'user', 
            content: `Evaluate the following interview session.\n\nMode ID: ${modeId || 'unspecified'}\n\nTranscript:\n\"\"\"\n${transcript}\n\"\"\"` 
          }
        ],
        temperature: 0.2
      }),
    });

    if (!openAiResponse.ok) {
      const errorText = await openAiResponse.text();
      return new Response(JSON.stringify({ 
        error: 'Failed to complete OpenAI assessment', 
        details: errorText 
      }), {
        status: openAiResponse.status,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    const completionData = await openAiResponse.json();
    const resultJsonString = completionData.choices?.[0]?.message?.content;

    if (!resultJsonString) {
      return new Response(JSON.stringify({ error: 'No content returned from OpenAI Chat Completions' }), {
        status: 502,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // Parse to ensure it is valid JSON before sending back to client
    const structuredAssessment = JSON.parse(resultJsonString);

    return new Response(JSON.stringify(structuredAssessment), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });

  } catch (error) {
    return new Response(JSON.stringify({ 
      error: 'Internal Server Error during transcript assessment', 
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

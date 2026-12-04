// Supabase Edge Function: government-assistant
// Grounded Q&A for Swasthya Sahayak using verified government knowledge entries.
// Keeps AI provider credentials strictly in server-side secrets:
//   AI_API_KEY, AI_API_URL, AI_MODEL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const authHeader = req.headers.get('Authorization')

  if (supabaseUrl && supabaseAnonKey) {
    if (!authHeader) {
      return jsonResponse({ error: 'Missing authorization header' }, 401)
    }
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data, error } = await client.auth.getUser()
    if (error || !data?.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401)
    }
  }

  let payload: {
    question?: unknown
    language?: unknown
    retrievedSchemes?: unknown
    history?: unknown
  }
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400)
  }

  const question = typeof payload.question === 'string' ? payload.question.trim() : ''
  const language = typeof payload.language === 'string' ? payload.language : 'en'
  const retrievedSchemes = Array.isArray(payload.retrievedSchemes) ? payload.retrievedSchemes.slice(0, 5) : []
  const history = Array.isArray(payload.history) ? payload.history.slice(-4) : []

  if (!question || question.length > 2000) {
    return jsonResponse({ error: 'Question must be between 1 and 2000 characters.' }, 400)
  }

  const aiApiKey = Deno.env.get('AI_API_KEY')
  const aiApiUrl = Deno.env.get('AI_API_URL')
  const aiModel = Deno.env.get('AI_MODEL') || 'gpt-4o-mini'

  if (!aiApiKey || !aiApiUrl) {
    return jsonResponse({ error: 'Cloud AI provider is not configured on the server.' }, 503)
  }

  const systemPrompt = [
    'You are Swasthya Sahayak, a Government Benefits Assistant for ASHA workers in India.',
    'STRICT GROUNDING & SAFETY RULES:',
    '1. Answer ONLY using the verified government schemes provided in retrievedSchemes.',
    '2. Never invent schemes, eligibility rules, rupee amounts, deadlines, or application portals.',
    '3. If retrievedSchemes does not contain a reliable answer, say: "I could not verify this information from an official government source. Please contact your nearest government health office or ASHA supervisor for confirmation."',
    '4. Never guarantee eligibility or payment release, never request Aadhaar/bank/password details, and never give medical diagnoses or prescriptions.',
    '5. Keep official scheme names accurate; explain simply in language code: ' + language + ' (if Tulu "tcy" or untranslatable, respond in simple English).',
    '6. Return ONLY valid JSON with keys: answer (string), verifyWith (string).',
  ].join('\n')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)

  try {
    const aiRes = await fetch(aiApiUrl, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${aiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: aiModel,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: JSON.stringify({ question, history, retrievedSchemes }),
          },
        ],
      }),
    })

    if (!aiRes.ok) {
      return jsonResponse({ error: 'Upstream AI service returned an error.' }, 502)
    }

    const aiJson = await aiRes.json()
    const rawContent = aiJson?.choices?.[0]?.message?.content
    if (typeof rawContent !== 'string') {
      return jsonResponse({ error: 'AI response did not contain structured output.' }, 502)
    }

    const parsed = JSON.parse(rawContent)
    if (typeof parsed?.answer !== 'string' || !parsed.answer.trim()) {
      return jsonResponse({ error: 'AI response missing answer.' }, 502)
    }

    return jsonResponse(
      {
        reply: {
          answer: parsed.answer.trim(),
          verifyWith:
            typeof parsed.verifyWith === 'string' && parsed.verifyWith.trim()
              ? parsed.verifyWith.trim()
              : 'Confirm latest circulars with your PHC / ANM / ASHA supervisor.',
        },
      },
      200
    )
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError'
    return jsonResponse(
      { error: isTimeout ? 'AI request timed out.' : 'Failed to process AI response.' },
      isTimeout ? 504 : 502
    )
  } finally {
    clearTimeout(timeout)
  }
})

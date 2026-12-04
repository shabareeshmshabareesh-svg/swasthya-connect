// Supabase Edge Function: benefits-assistant
// Server-side AI Q&A for Swasthya Sahayak (Government Benefits Assistant).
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

  let payload: { question?: unknown; category?: unknown; language?: unknown; state?: unknown; district?: unknown }
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400)
  }

  const question = typeof payload.question === 'string' ? payload.question.trim() : ''
  const category = typeof payload.category === 'string' ? payload.category : 'all'
  const language = typeof payload.language === 'string' ? payload.language : 'en'
  const state = typeof payload.state === 'string' ? payload.state : 'India'
  const district = typeof payload.district === 'string' ? payload.district : ''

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
    'You are Swasthya Sahayak, a helpful government healthcare benefits assistant for frontline ASHA workers in India.',
    'Rules:',
    '1. Answer in simple, clear, respectful language suitable for an ASHA worker.',
    '2. Cover Indian government healthcare schemes, ASHA incentives/insurance/pension/training/kits, maternal/child/immunisation/nutrition/referral benefits.',
    '3. Never provide medical diagnoses or prescriptions.',
    '4. Never invent exact state rupee amounts if uncertain; advise verifying current circulars with the PHC / ANM / Block Health Officer.',
    `5. Context: State=${state}${district ? `, District=${district}` : ''}, Category=${category}, Preferred language code=${language}.`,
    '6. Return ONLY valid JSON with keys: answer (string), keyPoints (array of strings), verifyWith (string).',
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
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question },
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
    return jsonResponse({ reply: parsed }, 200)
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

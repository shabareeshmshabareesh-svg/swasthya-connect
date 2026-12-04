// Supabase Edge Function: visit-extract
// Server-side AI extraction for Swasthya Connect.
// Keeps AI provider credentials strictly in server-side secrets:
//   AI_API_KEY, AI_API_URL (OpenAI-compatible chat completions endpoint), AI_MODEL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const EXPECTED_VISIT_TYPES = [
  'Home Visit',
  'Antenatal Check-up',
  'Postnatal Care',
  'Immunization',
  'Follow-up Check',
  'General Screening',
]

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

  // Verify Supabase user session when backend auth is configured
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

  let payload: { note?: unknown; language?: unknown; referenceDate?: unknown }
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400)
  }

  const note = typeof payload.note === 'string' ? payload.note.trim() : ''
  const language = typeof payload.language === 'string' ? payload.language : 'en'
  const referenceDate =
    typeof payload.referenceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.referenceDate)
      ? payload.referenceDate
      : new Date().toISOString().slice(0, 10)

  if (!note || note.length > 4000) {
    return jsonResponse({ error: 'Field visit description must be between 1 and 4000 characters.' }, 400)
  }

  const aiApiKey = Deno.env.get('AI_API_KEY')
  const aiApiUrl = Deno.env.get('AI_API_URL')
  const aiModel = Deno.env.get('AI_MODEL') || 'gpt-4o-mini'

  if (!aiApiKey || !aiApiUrl) {
    return jsonResponse({ error: 'Cloud AI provider is not configured on the server.' }, 503)
  }

  const systemPrompt = [
    'You are an assistant helping frontline ASHA health workers structure field visit notes into JSON.',
    'Rules:',
    '1. Extract ONLY facts explicitly stated in the note. Never invent missing patient details, dates, or diagnoses.',
    '2. Never provide medical diagnoses or prescriptions.',
    '3. Return ONLY valid JSON with these exact keys:',
    '   patientName (string), householdHint (string), visitDate (YYYY-MM-DD or ""),',
    `   visitPurpose (one of: ${EXPECTED_VISIT_TYPES.join(', ')}, or ""),`,
    '   observations (string), healthEducation (string), referralInfo (string),',
    '   followUpRequired (boolean), suggestedFollowUpDate (YYYY-MM-DD or ""),',
    '   additionalNotes (string), uncertainFields (array of strings naming any uncertain or missing fields).',
    `4. Reference date is ${referenceDate}. Input language hint: ${language}.`,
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
          { role: 'user', content: note },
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
    return jsonResponse({ extracted: parsed }, 200)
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

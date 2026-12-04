// Supabase Edge Function: text-to-speech
// Optional server-side Cloud TTS for natural-sounding regional language speech.
// Keeps provider credentials strictly in server-side secrets:
//   TTS_API_KEY, TTS_API_URL, TTS_VOICE_MAP (optional JSON)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { encodeBase64 } from 'https://deno.land/std@0.224.0/encoding/base64.ts'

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

  let payload: { text?: unknown; language?: unknown }
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400)
  }

  const text = typeof payload.text === 'string' ? payload.text.trim() : ''
  const language = typeof payload.language === 'string' ? payload.language : 'en'

  if (!text || text.length > 2000) {
    return jsonResponse({ error: 'Text must be between 1 and 2000 characters.' }, 400)
  }

  const ttsApiKey = Deno.env.get('TTS_API_KEY')
  const ttsApiUrl = Deno.env.get('TTS_API_URL')
  if (!ttsApiKey || !ttsApiUrl) {
    return jsonResponse({ error: 'Cloud TTS provider is not configured on the server.' }, 503)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)

  try {
    const res = await fetch(ttsApiUrl, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${ttsApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input: text, language }),
    })

    if (!res.ok) {
      return jsonResponse({ error: 'Upstream Cloud TTS provider returned an error.' }, 502)
    }

    const bytes = new Uint8Array(await res.arrayBuffer())
    const mimeType = res.headers.get('Content-Type') || 'audio/mpeg'
    return jsonResponse({ audioBase64: encodeBase64(bytes), mimeType }, 200)
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError'
    return jsonResponse(
      { error: isTimeout ? 'Cloud TTS request timed out.' : 'Failed to generate audio.' },
      isTimeout ? 504 : 502
    )
  } finally {
    clearTimeout(timeout)
  }
})

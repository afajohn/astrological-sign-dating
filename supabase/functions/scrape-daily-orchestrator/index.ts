// @ts-nocheck
// Supabase Edge Function: orchestrate daily horoscope scrapers (western + Chinese)
// This function sequentially invokes the existing scraping edge functions and aggregates their results.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const TARGET_FUNCTIONS = [
  'scrape-daily-cafe',
  'scrape-chinese-astrosage',
] as const

type OrchestratedResult = {
  function: string
  ok: boolean
  status: number
  durationMs: number
  body?: unknown
  error?: string
}

const buildFunctionsOrigin = (): string => {
  const baseUrl = new URL(SUPABASE_URL)
  const functionsHost = baseUrl.host.replace('.supabase.co', '.functions.supabase.co')
  return `${baseUrl.protocol}//${functionsHost}`
}

const FUNCTIONS_ORIGIN = buildFunctionsOrigin()

async function invokeFunction(name: (typeof TARGET_FUNCTIONS)[number]): Promise<OrchestratedResult> {
  const start = performance.now()
  const endpoint = `${FUNCTIONS_ORIGIN}/${name}`

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({ trigger: 'scrape-daily-orchestrator' }),
    })

    const durationMs = Math.round(performance.now() - start)
    const result: OrchestratedResult = {
      function: name,
      ok: response.ok,
      status: response.status,
      durationMs,
    }

    const contentType = response.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      result.body = await response.json()
    } else {
      result.body = await response.text()
    }

    if (!response.ok) {
      result.error = `Invocation failed with status ${response.status}`
    }

    return result
  } catch (error) {
    const durationMs = Math.round(performance.now() - start)
    const errMessage = error instanceof Error ? error.message : String(error)
    console.error(`Failed to invoke ${name}:`, errMessage)
    return {
      function: name,
      ok: false,
      status: 0,
      durationMs,
      error: errMessage,
    }
  }
}

serve(async () => {
  const startedAt = new Date().toISOString()
  const results: OrchestratedResult[] = []

  for (const fn of TARGET_FUNCTIONS) {
    const result = await invokeFunction(fn)
    results.push(result)
  }

  const success = results.every((r) => r.ok)
  const status = success ? 200 : 207

  return new Response(
    JSON.stringify({
      startedAt,
      completedAt: new Date().toISOString(),
      success,
      results,
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  )
})



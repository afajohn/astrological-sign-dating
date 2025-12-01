// @ts-nocheck
// Supabase Edge Function: Scrape CafeAstrology daily horoscopes (12 signs)
// NOTE: Ensure scraping aligns with target site terms and applicable law before enabling.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.1'
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.39/deno-dom-wasm.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

const SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
]

const URLS: Record<string, string> = {
  Aries: 'https://cafeastrology.com/ariesdailyhoroscope.html',
  Taurus: 'https://cafeastrology.com/taurusdailyhoroscope.html',
  Gemini: 'https://cafeastrology.com/geminidailyhoroscope.html',
  Cancer: 'https://cafeastrology.com/cancerdailyhoroscope.html',
  Leo: 'https://cafeastrology.com/leodailyhoroscope.html',
  Virgo: 'https://cafeastrology.com/virgodailyhoroscope.html',
  Libra: 'https://cafeastrology.com/libradailyhoroscope.html',
  Scorpio: 'https://cafeastrology.com/scorpiodailyhoroscope.html',
  Sagittarius: 'https://cafeastrology.com/sagittariusdailyhoroscope.html',
  Capricorn: 'https://cafeastrology.com/capricorndailyhoroscope.html',
  Aquarius: 'https://cafeastrology.com/aquariusdailyhoroscope.html',
  Pisces: 'https://cafeastrology.com/piscesdailyhoroscope.html',
}

const BRANDING_PATTERNS: RegExp[] = [
  /Cafe Astrology/gi,
  /CafeAstrology\.com/gi,
  /Astrology Cafe/gi,
  /Daily Horoscope/gi,
  /Horoscope Overview/gi,
  /©\s*Cafe Astrology/gi,
  /\(c\)\s*\d{4}/gi,
  /click here[^.]*\./gi,
  /all about [a-z]+/gi,
]

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; HoroscopeFetcher/1.0; +https://example.com)',
      },
    })
    if (!res.ok) {
      console.error(`Fetch failed (${res.status}) for ${url}`)
      return null
    }
    return await res.text()
  } catch (error) {
    console.error(`Fetch error for ${url}:`, error)
    return null
  }
}

function extractMainText(html: string): string | null {
  if (!html) return null

  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  if (!doc) return null

  const entryContent = doc.querySelector('.entry-content')
  if (!entryContent) return null

  const paragraphs = Array.from(entryContent.querySelectorAll('p'))
    .map((p) => (p.textContent ?? '').trim())
    .filter((content) => content.length > 0)

  if (paragraphs.length < 3) return null

  let text = paragraphs[2]

  for (const pattern of BRANDING_PATTERNS) {
    text = text.replace(pattern, '')
  }

  text = text
    .replace(/\s+/g, ' ')
    .replace(/\s+\./g, '.')
    .replace(/\s+,/g, ',')
    .trim()

  const sentences = text.match(/[^.!?]+[.!?…]+/g) ?? []
  const remainder = text.replace(sentences.join(''), '').trim()
  if (remainder.length > 0) {
    sentences.push(remainder)
  }

  if (sentences.length > 0) {
    const lines: string[] = []
    let buffer: string[] = []
    for (const sentence of sentences) {
      buffer.push(sentence.trim())
      if (buffer.length === 2) {
        lines.push(buffer.join(' '))
        buffer = []
      }
    }
    if (buffer.length > 0) {
      lines.push(buffer.join(' '))
    }
    text = lines.join('\n\n')
  }

  if (text.length > 4000) text = text.slice(0, 4000).concat('…')

  if (text.length < 40) return null
  return text || null
}

async function upsertDaily(sign: string, content: string) {
  const today = new Date().toISOString().slice(0, 10)
  const { error } = await supabase
    .from('astrology_daily_cache')
    .upsert(
      {
        sign,
        date: today,
        type: 'horoscope',
        content,
        source: 'cafeastrology.com',
      },
      { onConflict: 'sign,date,type' },
    )
  if (error) {
    throw new Error(`Upsert failed for ${sign}: ${error.message}`)
  }
}

serve(async () => {
  const date = new Date().toISOString().slice(0, 10)
  const results: Array<{ sign: string; ok: boolean; reason?: string }> = []

  for (const sign of SIGNS) {
    const url = URLS[sign]
    try {
      const html = await fetchHtml(url)
      if (!html) {
        results.push({ sign, ok: false, reason: 'fetch_failed' })
        continue
      }
      const text = extractMainText(html)
      if (!text) {
        results.push({ sign, ok: false, reason: 'parse_failed' })
        continue
      }
      await upsertDaily(sign, text)
      results.push({ sign, ok: true })
    } catch (error) {
      console.error(`Processing failed for ${sign}:`, error)
      const reason = error instanceof Error ? error.message : 'unknown_error'
      results.push({ sign, ok: false, reason })
    }
  }

  const successCount = results.filter((r) => r.ok).length
  return new Response(JSON.stringify({ date, successCount, results }), {
    status: successCount === SIGNS.length ? 200 : 207,
    headers: { 'Content-Type': 'application/json' },
  })
})


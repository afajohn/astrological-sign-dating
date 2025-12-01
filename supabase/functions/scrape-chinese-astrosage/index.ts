// @ts-nocheck
// Supabase Edge Function: Scrape AstroSage daily Chinese horoscopes (12 animal signs)
// Ensure scraping respects AstroSage terms of service and applicable law before enabling.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.1'
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.39/deno-dom-wasm.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

const SIGNS = [
  'Rat',
  'Ox',
  'Tiger',
  'Rabbit',
  'Dragon',
  'Snake',
  'Horse',
  'Sheep',
  'Monkey',
  'Rooster',
  'Dog',
  'Pig',
] as const

const URLS: Record<(typeof SIGNS)[number], string> = {
  Rat: 'https://www.astrosage.com/chinese-horoscope/rat-chinese-horoscope.asp',
  Ox: 'https://www.astrosage.com/chinese-horoscope/ox-chinese-horoscope.asp',
  Tiger: 'https://www.astrosage.com/chinese-horoscope/tiger-chinese-horoscope.asp',
  Rabbit: 'https://www.astrosage.com/chinese-horoscope/rabbit-chinese-horoscope.asp',
  Dragon: 'https://www.astrosage.com/chinese-horoscope/dragon-chinese-horoscope.asp',
  Snake: 'https://www.astrosage.com/chinese-horoscope/snake-chinese-horoscope.asp',
  Horse: 'https://www.astrosage.com/chinese-horoscope/horse-chinese-horoscope.asp',
  Sheep: 'https://www.astrosage.com/chinese-horoscope/sheep-chinese-horoscope.asp',
  Monkey: 'https://www.astrosage.com/chinese-horoscope/monkey-chinese-horoscope.asp',
  Rooster: 'https://www.astrosage.com/chinese-horoscope/rooster-chinese-horoscope.asp',
  Dog: 'https://www.astrosage.com/chinese-horoscope/dog-chinese-horoscope.asp',
  Pig: 'https://www.astrosage.com/chinese-horoscope/pig-chinese-horoscope.asp',
}

const MAX_CONTENT_LENGTH = 4000
const MIN_CONTENT_LENGTH = 40

const sentenceRegex = /[^.!?]+[.!?…]+/g

const CLEAN_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\u2018|\u2019|\u2032/g, "'"],
  [/\u201C|\u201D|\u2033/g, '"'],
  [/\u2014|\u2013/g, '-'],
  [/\s+:\s+/g, ': '],
]

const EXCLUDE_PATTERNS: RegExp[] = [
  /^remedial/i,
  /^donate/i,
  /^chant/i,
  /^you may also/i,
  /^also read/i,
  /^suggested remedy/i,
  /^remedies/i,
  /^remedy/i,
  /^fortune today/i,
  /read more/i,
  /lucky (colour|color|number)/i,
]

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AstroDatingChineseDaily/1.0; +https://astrodating.example)',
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

function sanitizeParagraph(text: string): string | null {
  if (!text) return null
  let normalized = text
  for (const [pattern, replacement] of CLEAN_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement)
  }
  normalized = normalized
    .replace(/\s+/g, ' ')
    .replace(/\s+\./g, '.')
    .replace(/\s+,/g, ',')
    .replace(/\s+-\s+/g, ' - ')
    .trim()

  if (!normalized) return null

  for (const pattern of EXCLUDE_PATTERNS) {
    if (pattern.test(normalized)) {
      return null
    }
  }

  return normalized
}

function extractContent(html: string): string | null {
  if (!html) return null

  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  if (!doc) return null

  const container = doc.querySelector('.card-view-content')
  if (!container) {
    console.error('Failed to locate .card-view-content container')
    return null
  }

  const paragraphs = Array.from(container.querySelectorAll('p'))
    .map((p) => sanitizeParagraph(p.textContent ?? ''))
    .filter((content): content is string => Boolean(content))

  if (paragraphs.length === 0) {
    console.error('No paragraph content found within .card-view-content')
    return null
  }

  const rawText = paragraphs.join(' ')
  const sentences = rawText.match(sentenceRegex) ?? []
  const remainder = rawText.replace(sentences.join(''), '').trim()
  if (remainder.length > 0) {
    sentences.push(remainder)
  }

  if (sentences.length === 0) {
    console.error('No sentences could be extracted from content')
    return null
  }

  const uniqueSentences = sentences.filter((sentence, index, array) => {
    const normalized = sentence.trim().toLowerCase()
    if (!normalized) return false
    return array.findIndex((candidate) => candidate.trim().toLowerCase() === normalized) === index
  })

  const chunks: string[] = []
  let buffer: string[] = []
  for (const sentence of uniqueSentences) {
    buffer.push(sentence.trim())
    if (buffer.length === 2) {
      chunks.push(buffer.join(' '))
      buffer = []
    }
  }
  if (buffer.length > 0) {
    chunks.push(buffer.join(' '))
  }

  let formatted = chunks.join('\n\n\n').trim()
  if (formatted.length > MAX_CONTENT_LENGTH) {
    formatted = formatted.slice(0, MAX_CONTENT_LENGTH).concat('…')
  }

  if (formatted.length < MIN_CONTENT_LENGTH) {
    console.error('Extracted content too short')
    return null
  }

  return formatted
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
        source: 'astrosage.com',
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

      const content = extractContent(html)
      if (!content) {
        results.push({ sign, ok: false, reason: 'parse_failed' })
        continue
      }

      await upsertDaily(sign, content)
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



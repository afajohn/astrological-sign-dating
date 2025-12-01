# Scrape Daily AstroSage Chinese Horoscopes

This note explains how to deploy and schedule the Supabase Edge Function that ingests daily Chinese-horoscope guidance from AstroSage into `astrology_daily_cache`.

## Prerequisites
- Supabase CLI `>=1.190.0`
- Logged in: `supabase login`
- Project linked at repo root: `supabase link --project-ref <your-ref>`
- Environment secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) already configured
- Confirm AstroSage terms of service allow your usage

## Deploy or Update the Function
```bash
cd <repo-root>
supabase functions deploy scrape-chinese-astrosage
```

### Required Secrets
Same service-role credentials as other scraping functions:
```bash
supabase secrets set SUPABASE_URL="https://<project>.supabase.co"
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your-service-role"
```

## Schedule Daily Execution (05:30 UTC ≈ 13:30 PHT)
```bash
supabase functions schedule set scrape-chinese-astrosage --cron "30 5 * * *"
```

Inspect or adjust schedules as needed:
```bash
supabase functions schedule list
supabase functions schedule set scrape-chinese-astrosage --cron "<new expression>"
```

## Manual Invocation
Trigger an on-demand scrape (useful after deployment or when debugging):
```bash
supabase functions invoke scrape-chinese-astrosage --no-verify-jwt
```

## Verification Checklist
1. After a run, query `astrology_daily_cache`:
   ```sql
   select sign, date, length(content)
   from astrology_daily_cache
   where date = current_date
     and source = 'astrosage.com'
   order by sign;
   ```
2. Confirm all 12 Chinese zodiac signs (`Rat` → `Pig`) have entries.
3. Each `content` block should appear with paragraphs separated by triple newlines and no leftover marketing lines.
4. Check logs when failures occur:
   ```bash
   supabase functions logs --name scrape-chinese-astrosage --since 1d
   ```

## Maintenance Notes
- AstroSage markup may change; adjust `.card-view-content` parsing or sentence chunking in `extractContent` if output breaks.
- Respect crawl etiquette; avoid shortening the cron interval without reviewing site policy.
- Rotate the service-role key periodically and re-run `supabase secrets set`.



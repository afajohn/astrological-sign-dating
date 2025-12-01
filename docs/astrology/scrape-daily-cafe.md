# Scrape Daily CafeAstrology Horoscopes

This guide covers deploying and scheduling the Supabase Edge Function that ingests daily CafeAstrology.com horoscopes into `astrology_daily_cache`.

## Prerequisites
- Supabase CLI `>=1.190.0`
- Logged in: `supabase login`
- Project linked at repo root: `supabase link --project-ref <your-ref>`
- Environment secrets set in Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`)
- Review target site terms of use and ensure scraping is permitted in your jurisdiction

## Deploy or Update the Function
```bash
cd <repo-root>
supabase functions deploy scrape-daily-cafe
```

### Required Secrets
```bash
supabase secrets set SUPABASE_URL="https://<project>.supabase.co"
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your-service-role"
```

Secrets only need to be configured once per project (repeat when rotating keys).

## Schedule Daily Execution (5:00 UTC ≈ 13:00 PHT)
```bash
supabase functions schedule set scrape-daily-cafe --cron "0 5 * * *"
```

To inspect existing schedules:
```bash
supabase functions schedule list
```

To trigger a manual run (e.g., after deployment):
```bash
supabase functions invoke scrape-daily-cafe --no-verify-jwt
```
  supabase functions schedule set scrape-daily-cafe --cron "* * * * *"
  # …observe it run…
  supabase functions schedule set scrape-daily-cafe --cron "0 5 * * *"

  
## Verification Checklist
1. Wait for the cron or manual invocation to complete.
2. Query `astrology_daily_cache` for today:
   ```sql
   select sign, date, length(content)
   from astrology_daily_cache
   where date = current_date
   order by sign;
   ```
3. Confirm 12 rows, non-zero `length(content)`, and absence of CafeAstrology branding in `content`.
4. Review logs if rows are missing:
   ```bash
   supabase functions logs --name scrape-daily-cafe --since 1d
   ```

## Maintenance Tips
- CafeAstrology markup changes can break extraction. Adjust `extractMainText` heuristics when needed.
- If the site blocks frequent requests, lengthen the cron or add random delays.
- Rotate the service-role key routinely and update Supabase secrets.


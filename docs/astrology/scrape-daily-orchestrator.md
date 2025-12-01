# Daily Horoscope Scraper Orchestrator

This function coordinates the western (`scrape-daily-cafe`) and Chinese (`scrape-chinese-astrosage`) scrapers. It simply invokes both functions with the service-role key and surfaces a combined status payload.

## Deploy / Update
```bash
cd <repo-root>
supabase functions deploy scrape-daily-orchestrator
```

The function reuses the same `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets already required by the individual scrapers.

## Schedule (05:45 UTC)
The default cron expression runs the orchestrator shortly after the individual scrapers:
```bash
supabase functions schedule set scrape-daily-orchestrator --cron "45 5 * * *"
```

If you prefer to rely on the orchestrator only, disable the per-scraper schedules first and then adjust the orchestrator cron to your desired cadence.

## Manual Run
Use this after deployment or when investigating failures:
```bash
supabase functions invoke scrape-daily-orchestrator --no-verify-jwt
```

## Output
The response aggregates each downstream invocation:
```json
{
  "startedAt": "2025-11-08T05:45:01.234Z",
  "completedAt": "2025-11-08T05:45:32.110Z",
  "success": true,
  "results": [
    {
      "function": "scrape-daily-cafe",
      "ok": true,
      "status": 200,
      "durationMs": 18234,
      "body": { "...": "..." }
    },
    {
      "function": "scrape-chinese-astrosage",
      "ok": true,
      "status": 200,
      "durationMs": 11456,
      "body": { "...": "..." }
    }
  ]
}
```

A mixed-success run returns HTTP 207 with the failure details preserved in `results[i].error`.



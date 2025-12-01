# Daily Quotes System - Configuration Guide

## Overview

The daily quotes system integrates with the Astrologer API to generate personalized astrological guidance based on transit charts. The system supports 7 categories (life, career, heartbreak, finances, losses, health, motivation) and automatically adjusts quotes based on time of day.

## Configuration

### Environment Variables

Add these to your `.env` file or Expo environment configuration:

```env
EXPO_PUBLIC_ASTROLOGER_API_URL=https://your-astrologer-api-endpoint.com
EXPO_PUBLIC_ASTROLOGER_API_KEY=your-api-key-if-required
```

**Note:** If you're using a self-hosted Astrologer API instance, update the URL accordingly. If the API doesn't require authentication, you can omit the API key.

### Testing Without API

If the Astrologer API is not configured, the system will:
- Show sample quotes when users try to generate quotes
- Display existing quotes from the database
- Gracefully handle API errors

## Features

### 1. Daily Quotes Screen
- Access via the "✨ Quotes" tab in bottom navigation
- Generate all quotes at once with "Generate All Quotes" button
- Generate individual quotes by category
- View quotes for all 7 categories

### 2. Home Screen Integration
- Displays daily "Life" category quote on user's home profile
- Automatically loads if quote exists in database

### 3. Profile Detail Integration
- Shows daily quote when viewing other users' profiles
- Displays quote for the profile being viewed

## How It Works

1. **User Profile Requirements:**
   - Birth date (required)
   - Country (required - for timezone/coordinates)
   - Western sign is calculated automatically from birth date

2. **Quote Generation:**
   - Fetches transit chart from Astrologer API for today's date
   - Analyzes planetary aspects and transits
   - Generates personalized quote based on category and time of day
   - Stores quote in database for future retrieval

3. **Quote Categories:**
   - **Life** - General daily guidance
   - **Career** - Professional and work-related
   - **Love** - Relationships and connections
   - **Finances** - Financial opportunities and planning
   - **Health** - Physical and mental well-being
   - **Motivation** - Energy and drive
   - **Transformation** - Changes and growth

## API Integration

The system uses the following Astrologer API endpoints:

- `POST /api/v4/transit-chart` - For generating transit charts
- `POST /api/v4/birth-chart` - For natal chart calculations (future use)

### Request Format

```json
{
  "subject": {
    "year": 1990,
    "month": 12,
    "day": 15,
    "hour": 12,
    "minute": 0,
    "longitude": 120.9842,
    "latitude": 14.5995,
    "city": "Manila",
    "nation": "PH",
    "timezone": "Asia/Manila",
    "name": "John Doe",
    "zodiac_type": "Tropic",
    "house_system": "P"
  },
  "transit_date": {
    "year": 2025,
    "month": 1,
    "day": 15
  }
}
```

## Database Schema

Quotes are stored in the `astrology_quotes` table with the following constraints:
- One quote per user, system, date, category, time_of_day, and sign (unique constraint)
- Quotes are user-specific but can be public (user_id can be null for generic quotes)

## Future Enhancements

1. **Scheduled Generation:** Backend service to generate quotes daily for all users
2. **Historical Quotes:** Calendar view to see past quotes
3. **Custom Categories:** Allow users to request quotes for specific life areas
4. **Push Notifications:** Alert users when new quotes are generated
5. **Share Quotes:** Allow users to share quotes on social media

## Troubleshooting

### Quotes Not Generating

1. Check that `EXPO_PUBLIC_ASTROLOGER_API_URL` is set correctly
2. Verify the API endpoint is accessible
3. Check network connectivity
4. Review console logs for API errors

### Missing Quotes on Profile

1. Ensure user has completed profile (birth date, country)
2. Check if quote exists in database for today's date
3. Try generating quote manually from Quotes screen

### API Errors

- If API returns 401/403: Check API key configuration
- If API returns 500: Service may be down, check API status
- Network errors: Verify internet connection

## References

- [Astrologer API GitHub](https://github.com/g-battaglia/Astrologer-API)
- Implementation Plan: `specs/main/daily-quotes-integration-plan.md`


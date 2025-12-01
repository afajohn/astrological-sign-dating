# Daily Quotes Integration Plan - Astrologer API

## Overview

This document outlines the plan for integrating daily astrology quotes using the [Astrologer API](https://github.com/g-battaglia/Astrologer-API) and storing them in the `astrology_quotes` table.

## Astrologer API Study

### Key Endpoints

Based on the Astrologer API documentation, the following endpoints are relevant:

1. **Transit Chart** (`/api/v4/transit-chart`)
   - Generates a transit chart showing current planetary positions and aspects
   - Useful for generating daily predictions based on current transits
   - Input: Subject's birth data + current date
   - Output: Planetary positions, aspects, and SVG chart

2. **Birth Chart** (`/api/v4/birth-chart`)
   - Full natal chart generation
   - Can be used for initial profile setup and compatibility calculations

3. **Synastry Chart** (`/api/v4/synastry-chart`)
   - For compatibility calculations between two users
   - Already planned for future compatibility enhancements

### API Requirements

- **Base URL**: `https://api.astrologer-api.com` (or similar - verify actual endpoint)
- **Authentication**: May require API key (check subscription requirements)
- **Request Format**: JSON POST requests
- **Response Format**: JSON with astrological data

### Transit Chart Request Example

```json
{
  "subject": {
    "year": 1990,
    "month": 12,
    "day": 15,
    "hour": 10,
    "minute": 30,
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

The `astrology_quotes` table structure:

```sql
CREATE TABLE public.astrology_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  content text NOT NULL,
  category character varying NOT NULL CHECK (category IN ('life', 'career', 'heartbreak', 'finances', 'losses', 'health', 'motivation')),
  time_of_day character varying NOT NULL CHECK (time_of_day IN ('morning', 'afternoon', 'evening')),
  sign character varying NOT NULL,
  generated_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  date date NOT NULL,
  astrology_system character varying NOT NULL CHECK (astrology_system IN ('western', 'chinese', 'vedic')),
  CONSTRAINT astrology_quotes_unique_daily UNIQUE (user_id, astrology_system, date, category, time_of_day, sign)
);
```

## Implementation Strategy

### Phase 1: API Integration Layer

1. **Create Astrologer API Client**
   - Location: `mainsrc/lib/astrology/astrologerApi.ts`
   - Functions:
     - `fetchTransitChart(subjectData, transitDate)`
     - `fetchBirthChart(subjectData)`
     - Handle authentication/API key
     - Error handling and retry logic

2. **Environment Configuration**
   - Add `ASTROLOGER_API_URL` to environment variables
   - Add `ASTROLOGER_API_KEY` (if required)

### Phase 2: Transit Analysis & Quote Generation

1. **Transit Data Processing**
   - Parse transit chart response
   - Identify significant aspects (conjunctions, squares, trines, etc.)
   - Extract planetary positions and their meanings

2. **Quote Generation Logic**
   - Map transit aspects to quote categories:
     - **Career**: Mercury/Venus transits, 10th house emphasis
     - **Love/Heartbreak**: Venus/Mars transits, 5th/7th house
     - **Finances**: Jupiter/Saturn transits, 2nd/8th house
     - **Health**: Mars/Pluto transits, 6th/12th house
     - **Life**: Major planet transits, general aspects
     - **Motivation**: Sun/Moon transits, 1st house
     - **Losses**: Saturn/Pluto transits, challenging aspects

3. **Time-of-Day Assignment**
   - **Morning**: Focus on new beginnings, energy, career
   - **Afternoon**: Relationships, communication, balance
   - **Evening**: Reflection, personal growth, rest

### Phase 3: Quote Storage & Retrieval

1. **Backend Service (Future)**
   - Scheduled job to generate quotes daily
   - Batch processing for all users
   - Store in `astrology_quotes` table

2. **Mobile App Integration**
   - API to fetch user's daily quotes
   - Filter by category, time_of_day, date
   - Display in profile or dedicated quotes screen

### Phase 4: Quote Display UI

1. **Profile Detail Screen Enhancement**
   - Add "Daily Quote" section
   - Show quote for current date/time
   - Allow category filtering

2. **Dedicated Quotes Screen (Future)**
   - Calendar view for historical quotes
   - Category filters
   - Share functionality

## Implementation Steps

### Step 1: Research & Setup
- [ ] Confirm Astrologer API endpoint URL
- [ ] Check if API key/subscription required
- [ ] Test API with sample requests
- [ ] Document response structure

### Step 2: Create API Client
- [ ] Create `mainsrc/lib/astrology/astrologerApi.ts`
- [ ] Implement transit chart fetching
- [ ] Add error handling
- [ ] Add retry logic

### Step 3: Quote Generation Logic
- [ ] Create transit aspect parser
- [ ] Implement category mapping logic
- [ ] Create quote template system (or use AI generation)
- [ ] Test with various birth charts

### Step 4: Database Integration
- [ ] Create API functions to store quotes
- [ ] Add RLS policies for `astrology_quotes` table
- [ ] Create function to fetch user quotes

### Step 5: UI Integration
- [ ] Add quote display to ProfileDetailScreen
- [ ] Create quote fetching logic
- [ ] Add loading states
- [ ] Style quote display

## Alternative Approach: Hybrid System

Since the Astrologer API provides transit data but not pre-written quotes, we can:

1. **Use Transit Data**: Fetch transit chart from Astrologer API
2. **Generate Quotes Locally**: Use transit aspects to generate personalized quotes
3. **AI Enhancement** (Optional): Use AI to create natural language quotes from transit data
4. **Template-Based**: Pre-written templates that are personalized with transit data

## Example Quote Generation Logic

```typescript
// Pseudo-code for quote generation
function generateQuote(transitChart, category: string, timeOfDay: string) {
  const aspects = transitChart.aspects;
  const significantTransit = findMostSignificantAspect(aspects, category);
  
  const quoteTemplate = getTemplateForCategory(category, timeOfDay);
  const personalizedQuote = personalizeTemplate(quoteTemplate, significantTransit);
  
  return personalizedQuote;
}

// Example: Career quote from Mercury transit
// "Mercury's current position brings clarity to your professional goals. 
//  This is an excellent time to communicate your ambitions and network strategically."
```

## Next Steps

1. **Immediate**: Confirm Astrologer API access and endpoint
2. **Short-term**: Create API client and test with sample data
3. **Medium-term**: Implement quote generation logic
4. **Long-term**: Build scheduled service for daily quote generation

## References

- [Astrologer API GitHub](https://github.com/g-battaglia/Astrologer-API)
- Database schema: `cursorTOsupabase.sql`
- Astrology compatibility matrix: `specs/main/compatibility-matrix.md`


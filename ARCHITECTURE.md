# Architecture Overview

## System Architecture

```
┌─────────────┐
│   RSS Feeds │
│   Sources   │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  Ingestion API  │ ──► raw_items
│  (Hourly Cron)  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Deduplication   │ ──► canonical_items
│ Service         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ AI Enrichment   │ ──► enrichments
│ (OpenAI)        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Matching &      │ ──► scores
│ Scoring         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Notifications   │ ──► notifications
│ (Alerts/Digest)│
└─────────────────┘
```

## Data Model

### Core Tables

1. **properties** - Portfolio properties with location, tenant, mortgage info
2. **sources** - RSS feeds and other data sources
3. **raw_items** - Raw ingested items from sources
4. **canonical_items** - Deduplicated items
5. **enrichments** - AI-generated analysis
6. **scores** - Matching and scoring results
7. **statuses** - User workflow status (new/triaged/dismissed/actioned)
8. **notifications** - Sent email records

### Relationships

```
properties (1) ──┐
                 │
                 ├──► scores.matched_property_ids (many-to-many)
                 │
sources (1) ──► raw_items (many)
                 │
                 └──► canonical_items (1)
                          │
                          ├──► enrichments (1)
                          ├──► scores (1)
                          ├──► statuses (1)
                          └──► notifications (many)
```

## Service Layer

### RSS Ingestion (`lib/services/rss-ingestion.ts`)

- Fetches RSS feeds using `rss-parser`
- Normalizes URLs (removes tracking params)
- Generates SHA-256 hash for deduplication
- Stores raw items with metadata

### Deduplication (`lib/services/deduplication.ts`)

- Normalizes titles and URLs
- Extracts key entities (councils, legislation, etc.)
- Uses Jaccard similarity for title matching
- Checks date window (7 days) for duplicates
- Creates canonical items or links to existing

### AI Enrichment (`lib/services/ai-enrichment.ts`)

- Calls OpenAI GPT-4o-mini with structured prompt
- Extracts:
  - Category (9 predefined categories)
  - Entities (councils, legislation, employers, projects, locations)
  - Locations (UK towns, counties, postcodes)
  - Summary (2 sentences)
  - Why it matters (1 sentence)
  - Suggested action (1 sentence)
  - Confidence level (high/medium/low)

### Matching & Scoring (`lib/services/matching-scoring.ts`)

**Matching Logic:**
1. Exact postcode match → relevance: 5, impact: 4
2. Town match → relevance: 4, impact: 3
3. County match → relevance: 3, impact: 2
4. Keyword + proximity → relevance: 2, impact: 2

**Scoring:**
- Relevance (0-5): How well item matches portfolio
- Impact (0-5): Potential effect on portfolio
- Urgency (0-5): Time sensitivity

**Alert Rules:**
- `(impact >= 4 AND relevance >= 3) OR urgency >= 4`

### Notifications (`lib/services/notifications.ts`)

- **Alerts**: Instant email for high-impact items
- **Daily Digest**: Summary of last 24 hours, grouped by category
- **Weekly Digest**: Trends analysis, top categories/locations

## API Routes

### Public Endpoints

- `GET /api/properties` - List properties
- `POST /api/properties` - Create property
- `GET /api/properties/[id]` - Get property
- `PUT /api/properties/[id]` - Update property
- `DELETE /api/properties/[id]` - Delete property
- `POST /api/properties/import` - Import from Excel

- `GET /api/risk-log` - List signals with filters
- `PUT /api/status/[id]` - Update signal status

- `GET /api/sources` - List sources
- `POST /api/sources` - Add source
- `PUT /api/sources/[id]` - Update source

### Protected Endpoints (Cron Secret)

- `POST /api/ingest` - Run full ingestion pipeline
- `POST /api/digest/daily` - Send daily digest
- `POST /api/digest/weekly` - Send weekly digest

## Frontend Pages

1. **Dashboard** (`/`) - Overview stats and quick actions
2. **Inbox** (`/inbox`) - New signals with status management
3. **Risk Log** (`/risk-log`) - Searchable table with filters
4. **Properties** (`/properties`) - Portfolio management with Excel import
5. **Property Detail** (`/properties/[id]`) - Property view with related signals
6. **Trends** (`/trends`) - Charts and analytics
7. **Settings** (`/settings`) - Email, thresholds, RSS sources

## Security Considerations

1. **Environment Variables**: All secrets in `.env.local`
2. **Cron Secret**: Protects scheduled job endpoints
3. **Input Validation**: Zod schemas (can be added)
4. **SQL Injection**: Supabase client handles parameterization
5. **Rate Limiting**: Should be added for production (e.g., Vercel Edge Config)

## Performance Optimizations

1. **Batch Processing**: Enrichment processes 50 items at a time
2. **Indexing**: Database indexes on frequently queried columns
3. **Caching**: Can add Redis for feed caching
4. **Pagination**: Risk log supports limit parameter

## Extensibility

### Adding New Source Types

1. Add source type to `SourceType` in `lib/types/database.ts`
2. Create new ingestion service (e.g., `lib/services/api-ingestion.ts`)
3. Update `ingestAllFeeds()` to handle new type
4. Add UI in Settings page

### Customizing Scoring

Edit `lib/services/matching-scoring.ts`:
- Adjust matching logic
- Modify score calculations
- Change alert thresholds

### Customizing AI Analysis

Edit prompt in `lib/services/ai-enrichment.ts`:
- Add new categories
- Change extraction requirements
- Adjust output format

## Monitoring & Observability

### Logging

- Console logs for errors
- Can integrate with Sentry/LogRocket
- Database logs in Supabase dashboard

### Metrics to Track

- Items ingested per feed
- Enrichment success rate
- Alert frequency
- Email delivery rate
- User engagement (status updates)

## Deployment Checklist

- [ ] Set all environment variables
- [ ] Run database migrations
- [ ] Configure email service domain
- [ ] Set up cron jobs
- [ ] Test ingestion pipeline
- [ ] Verify email delivery
- [ ] Set up error monitoring
- [ ] Configure backup strategy
- [ ] Review RLS policies
- [ ] Load test API endpoints

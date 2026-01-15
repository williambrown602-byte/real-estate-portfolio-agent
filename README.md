# Real Estate Portfolio Intelligence Agent

A production-ready web application that automatically monitors news and official sources for signals that could affect a property portfolio, then scores impact, summarizes, and alerts the user.

## Features

### Core Functionality

1. **Portfolio Management**
   - CRUD operations for properties
   - Excel import with automatic column mapping
   - Support for tenant information, mortgage details, and strategy types (BTL/HMO/SA)

2. **Signal Ingestion**
   - RSS feed parsing and ingestion
   - Extensible architecture for additional source types (API, Email, PDF)
   - Automatic deduplication and normalization

3. **AI Enrichment**
   - Automatic categorization (rates_finance, regulation_tax, planning_development, etc.)
   - Entity extraction (councils, legislation, employers, projects, locations)
   - Summary generation and relevance assessment
   - Suggested actions

4. **Matching & Scoring**
   - Location-based matching (postcode, town, county)
   - Keyword/watchlist matching with proximity fallback
   - Three-dimensional scoring: Relevance, Impact, Urgency (0-5 each)
   - Automatic alert triggering based on thresholds

5. **Notifications**
   - Instant email alerts for high-impact items
   - Daily digest emails
   - Weekly trend reports

6. **Risk Log & UI**
   - Inbox with status management (new/triaged/dismissed/actioned)
   - Searchable risk log with filters
   - Property-specific signal views
   - Trends dashboard with charts

## Tech Stack

- **Frontend**: Next.js 16 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **AI**: OpenAI GPT-4o-mini
- **Email**: Resend
- **Charts**: Recharts
- **Excel Parsing**: xlsx

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase

1. Create a new Supabase project at https://supabase.com
2. Run the migration file: `supabase/migrations/001_initial_schema.sql`
3. Get your project URL and anon key from Supabase dashboard

### 3. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

OPENAI_API_KEY=your_openai_api_key

RESEND_API_KEY=your_resend_api_key
NOTIFICATION_EMAIL_FROM=noreply@yourdomain.com
NOTIFICATION_EMAIL_TO=your@email.com

NEXT_PUBLIC_APP_URL=http://localhost:3000

CRON_SECRET=your_random_secret_for_cron_jobs
```

### 4. Run Development Server

```bash
npm run dev
```

Visit http://localhost:3000

## Scheduled Jobs

The application requires scheduled jobs to:
1. Ingest RSS feeds (hourly)
2. Process deduplication and enrichment (hourly)
3. Send daily digests (daily at 9 AM)
4. Send weekly digests (weekly on Monday)

### Option 1: GitHub Actions Cron

Create `.github/workflows/cron.yml`:

```yaml
name: Scheduled Jobs

on:
  schedule:
    - cron: '0 * * * *'  # Hourly
    - cron: '0 9 * * *'   # Daily at 9 AM
    - cron: '0 9 * * 1'   # Weekly on Monday

jobs:
  ingest:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Ingestion
        run: |
          curl -X POST ${{ secrets.APP_URL }}/api/ingest \
            -H "x-cron-secret: ${{ secrets.CRON_SECRET }}"
  
  daily-digest:
    runs-on: ubuntu-latest
    steps:
      - name: Send Daily Digest
        run: |
          curl -X POST ${{ secrets.APP_URL }}/api/digest/daily \
            -H "x-cron-secret: ${{ secrets.CRON_SECRET }}"
  
  weekly-digest:
    runs-on: ubuntu-latest
    steps:
      - name: Send Weekly Digest
        run: |
          curl -X POST ${{ secrets.APP_URL }}/api/digest/weekly \
            -H "x-cron-secret: ${{ secrets.CRON_SECRET }}"
```

### Option 2: Supabase Edge Functions + pg_cron

Set up Supabase Edge Functions with pg_cron extension.

### Option 3: External Cron Service

Use services like cron-job.org or EasyCron to hit the API endpoints.

## Excel Import Format

The Excel import supports flexible column naming. Common column names are automatically mapped:

**Required:**
- `nickname` / `name` / `property_name` - Property identifier

**Location (at least one required):**
- `postcode` / `post_code` / `postal_code`
- `town` / `city` / `location`
- `county` / `region`

**Optional:**
- `strategy` - BTL, HMO, SA, or Other
- `tenant_name` / `tenant` / `occupier`
- `tenant_type` / `tenant_category`
- `lender` / `mortgage_lender` / `bank`
- `mortgage_type` / `mortgage`
- `renewal_date` / `mortgage_renewal`
- `notes` / `note` / `comments`

## Usage

1. **Add Properties**: Import from Excel or add manually via the Properties page
2. **Configure Sources**: Add RSS feeds in Settings
3. **Set Email**: Configure your email address in Settings
4. **Monitor**: Check Inbox for new signals, Risk Log for all items, Trends for analytics
5. **Manage**: Update status of signals (triaged/actioned/dismissed) as you process them

## Architecture

### Data Flow

1. **Ingestion** → Raw items stored in `raw_items` table
2. **Deduplication** → Canonical items created in `canonical_items` table
3. **Enrichment** → AI analysis stored in `enrichments` table
4. **Scoring** → Matching and scoring in `scores` table
5. **Alerts** → Notifications sent and logged in `notifications` table

### Key Services

- `rss-ingestion.ts` - RSS feed fetching and parsing
- `deduplication.ts` - URL normalization and duplicate detection
- `ai-enrichment.ts` - OpenAI integration for categorization and summarization
- `matching-scoring.ts` - Property matching and score calculation
- `notifications.ts` - Email alert and digest generation

## Security

- Environment variables for all secrets
- Cron secret verification for scheduled jobs
- Input validation on all API endpoints
- Supabase RLS policies (configure as needed)

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy
5. Set up cron jobs (Vercel Cron or external service)

### Other Platforms

The app can be deployed to any platform supporting Next.js:
- Railway
- Render
- AWS Amplify
- DigitalOcean App Platform

## License

MIT

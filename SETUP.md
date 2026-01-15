# Setup Guide

## Quick Start

### 1. Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works)
- OpenAI API key
- Resend account (or another email service)

### 2. Database Setup

1. Go to https://supabase.com and create a new project
2. In the SQL Editor, run the contents of `supabase/migrations/001_initial_schema.sql`
3. Note your project URL and keys from Settings > API

### 3. Environment Variables

Create `.env.local` in the project root:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# OpenAI
OPENAI_API_KEY=sk-xxxxx

# Email (Resend)
RESEND_API_KEY=re_xxxxx
NOTIFICATION_EMAIL_FROM=noreply@yourdomain.com
NOTIFICATION_EMAIL_TO=your@email.com

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Cron Security
CRON_SECRET=generate_a_random_string_here
```

### 4. Install and Run

```bash
npm install
npm run dev
```

Visit http://localhost:3000

### 5. Initial Setup Steps

1. **Add Properties**: 
   - Go to Properties page
   - Click "Import Excel" and upload your portfolio spreadsheet
   - Or add properties manually

2. **Configure RSS Feeds**:
   - Go to Settings
   - Add RSS feed URLs (see `lib/config/default-feeds.ts` for examples)
   - Enable the feeds you want to monitor

3. **Set Email**:
   - Go to Settings
   - Enter your email address
   - Configure alert thresholds if needed

4. **Test Ingestion**:
   - Manually trigger: `POST /api/ingest` with header `x-cron-secret: your_secret`
   - Or wait for scheduled job

### 6. Set Up Scheduled Jobs

Choose one method:

#### Option A: GitHub Actions (Free)

1. Push code to GitHub
2. Add secrets in GitHub repo settings:
   - `APP_URL`: Your deployed app URL
   - `CRON_SECRET`: Same as in `.env.local`
3. Enable GitHub Actions in repo settings
4. Workflow will run automatically

#### Option B: External Cron Service

Use cron-job.org or similar:
- URL: `https://your-app.com/api/ingest`
- Method: POST
- Headers: `x-cron-secret: your_secret`
- Schedule: Hourly

#### Option C: Supabase Edge Functions

Set up pg_cron extension in Supabase and create scheduled functions.

## Excel Import Format

Your Excel file should have columns like:

| nickname | postcode | town | county | strategy | tenant_name | notes |
|----------|----------|------|--------|----------|-------------|-------|
| Property 1 | SW1A 1AA | London | Greater London | BTL | John Smith | Notes here |

The importer is flexible and will recognize common column name variations.

## Troubleshooting

### "Missing Supabase environment variables"
- Check `.env.local` exists and has all required variables
- Restart dev server after adding variables

### "Failed to fetch RSS feed"
- Check feed URL is accessible
- Some feeds may require authentication
- Check network/firewall settings

### "AI enrichment failed"
- Verify OpenAI API key is correct
- Check you have API credits
- Review OpenAI usage limits

### "Email not sending"
- Verify Resend API key
- Check email address is verified in Resend
- Review Resend logs for errors

### Database connection issues
- Verify Supabase project is active
- Check RLS policies if using auth
- Ensure service role key has proper permissions

## Next Steps

1. Customize alert thresholds in Settings
2. Add more RSS feeds relevant to your portfolio locations
3. Set up watchlist keywords for specific topics
4. Review and adjust scoring logic in `lib/services/matching-scoring.ts`
5. Customize email templates in `lib/services/notifications.ts`

## Support

For issues or questions, check:
- README.md for architecture details
- Code comments in service files
- Supabase logs for database issues
- Application logs for runtime errors

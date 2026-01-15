import { NextRequest, NextResponse } from 'next/server';
import { ingestAllFeeds } from '@/lib/services/rss-ingestion';
import { processDeduplication } from '@/lib/services/deduplication';
import { enrichAllPending } from '@/lib/services/ai-enrichment';
import { processAllPendingScoring } from '@/lib/services/matching-scoring';
import { sendAlert } from '@/lib/services/notifications';
import { supabaseAdmin } from '@/lib/supabase/service';

// Verify cron secret if provided
function verifyCronSecret(request: NextRequest): boolean {
  const secret = request.headers.get('x-cron-secret');
  const expectedSecret = process.env.CRON_SECRET;
  
  if (!expectedSecret) {
    return true; // No secret configured, allow
  }
  
  return secret === expectedSecret;
}

export async function POST(request: NextRequest) {
  // Verify cron secret
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  try {
    const results: any = {};
    
    // Step 1: Ingest RSS feeds
    console.log('Starting RSS ingestion...');
    results.ingestion = await ingestAllFeeds();
    
    // Step 2: Deduplication
    console.log('Starting deduplication...');
    results.deduplication = await processDeduplication();
    
    // Step 3: AI Enrichment
    console.log('Starting AI enrichment...');
    results.enrichment = await enrichAllPending();
    
    // Step 4: Matching and Scoring
    console.log('Starting matching and scoring...');
    results.scoring = await processAllPendingScoring();
    
    // Step 5: Send alerts for high-impact items
    console.log('Checking for alerts...');
    const { data: highImpactItems } = await supabaseAdmin
      .from('scores')
      .select('canonical_item_id, impact_score, relevance_score, urgency_score')
      .gte('impact_score', 4)
      .gte('relevance_score', 3)
      .or('urgency_score.gte.4');
    
    let alertsSent = 0;
    for (const item of highImpactItems || []) {
      try {
        await sendAlert(item.canonical_item_id);
        alertsSent++;
      } catch (error: any) {
        console.error(`Failed to send alert: ${error.message}`);
      }
    }
    
    results.alerts = { sent: alertsSent };
    
    return NextResponse.json({
      success: true,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Ingestion pipeline error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

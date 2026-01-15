import OpenAI from 'openai';
import { supabaseAdmin } from '@/lib/supabase/service';
import { CanonicalItem, Enrichment, Category, Confidence } from '@/lib/types/database';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const CATEGORIES: Category[] = [
  'rates_finance',
  'regulation_tax',
  'planning_development',
  'infrastructure_transport',
  'local_economy_jobs',
  'environment_risk',
  'crime_safety',
  'market_rents_prices',
  'other',
];

/**
 * Enriches a canonical item with AI analysis
 */
export async function enrichItem(canonicalItemId: string): Promise<void> {
  // Get canonical item
  const { data: canonicalItem, error: fetchError } = await supabaseAdmin
    .from('canonical_items')
    .select('*')
    .eq('id', canonicalItemId)
    .single();
  
  if (fetchError || !canonicalItem) {
    throw new Error(`Canonical item not found: ${canonicalItemId}`);
  }
  
  // Check if already enriched
  const { data: existing } = await supabaseAdmin
    .from('enrichments')
    .select('id')
    .eq('canonical_item_id', canonicalItemId)
    .maybeSingle();
  
  if (existing) {
    return; // Already enriched
  }
  
  // Get raw item for full content
  const { data: rawItem } = await supabaseAdmin
    .from('raw_items')
    .select('*')
    .eq('id', canonicalItem.raw_item_id)
    .single();
  
  const content = `${canonicalItem.title}\n\n${rawItem?.snippet || ''}`;
  
  // Call OpenAI for enrichment
  const prompt = `You are analyzing a news article or official update for a UK real estate investor. Analyze the following content and provide structured information:

Content:
${content}

URL: ${canonicalItem.canonical_url}

Provide a JSON response with:
1. category: one of ${CATEGORIES.join(', ')}
2. entities: object with keys like councils, legislation, employers, projects, locations (arrays of strings)
3. locations: array of UK locations mentioned (towns, counties, postcodes if present)
4. summary: max 2 sentences summarizing the key information
5. why_it_matters: 1 sentence explaining why this matters to a UK property investor
6. suggested_action: max 1 sentence suggesting what action to take (or null if none)
7. confidence: "high", "medium", or "low" based on how clear the relevance is

Only assign impact >= 4 if at least one of: area match, named council, named legislation, named infrastructure project, or official document link.

Return ONLY valid JSON, no markdown formatting.`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a real estate intelligence analyst. Provide structured JSON responses only.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });
    
    const responseText = completion.choices[0]?.message?.content || '{}';
    const analysis = JSON.parse(responseText);
    
    // Validate and insert enrichment
    const category = CATEGORIES.includes(analysis.category) ? analysis.category : 'other';
    const confidence: Confidence = ['high', 'medium', 'low'].includes(analysis.confidence) 
      ? analysis.confidence 
      : 'medium';
    
    const { error: insertError } = await supabaseAdmin
      .from('enrichments')
      .insert({
        canonical_item_id: canonicalItemId,
        category,
        entities_json: analysis.entities || {},
        locations_json: analysis.locations || [],
        summary: analysis.summary || 'No summary available',
        why_it_matters: analysis.why_it_matters || 'Relevance unclear',
        suggested_action: analysis.suggested_action || null,
        confidence,
      });
    
    if (insertError) {
      throw new Error(`Failed to insert enrichment: ${insertError.message}`);
    }
  } catch (error: any) {
    console.error(`AI enrichment failed for ${canonicalItemId}: ${error.message}`);
    // Insert a fallback enrichment
    await supabaseAdmin
      .from('enrichments')
      .insert({
        canonical_item_id: canonicalItemId,
        category: 'other',
        entities_json: {},
        locations_json: [],
        summary: 'Failed to analyze content',
        why_it_matters: 'Analysis unavailable',
        confidence: 'low',
      });
  }
}

/**
 * Enriches all unprocessed canonical items
 */
export async function enrichAllPending(): Promise<{ enriched: number; errors: number }> {
  const result = { enriched: 0, errors: 0 };
  
  // Get canonical items without enrichments (and not duplicates or filtered)
  const { data: canonicalItems, error } = await supabaseAdmin
    .from('canonical_items')
    .select(`
      id,
      duplicate_of
    `)
    .is('duplicate_of', null) // Excludes both duplicates AND filtered items
    .order('published_at', { ascending: false })
    .limit(50); // Process in batches
  
  if (error) {
    throw new Error(`Failed to fetch canonical items: ${error.message}`);
  }
  
  // Get already enriched items
  const { data: enrichedItems } = await supabaseAdmin
    .from('enrichments')
    .select('canonical_item_id');
  
  const enrichedIds = new Set((enrichedItems || []).map(e => e.canonical_item_id));
  
  // Process each item
  for (const item of canonicalItems || []) {
    if (enrichedIds.has(item.id)) {
      continue;
    }
    
    try {
      await enrichItem(item.id);
      result.enriched++;
    } catch (error: any) {
      console.error(`Error enriching item ${item.id}: ${error.message}`);
      result.errors++;
    }
  }
  
  return result;
}

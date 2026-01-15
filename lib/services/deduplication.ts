import { supabaseAdmin } from '@/lib/supabase/service';
import { RawItem, CanonicalItem } from '@/lib/types/database';
import { normalizeUrl } from './rss-ingestion';
import { differenceInDays, parseISO } from 'date-fns';
import { isRelevantToRealEstate } from './relevance-filter';

/**
 * Calculates similarity between two strings (simple Jaccard similarity)
 */
function calculateSimilarity(str1: string, str2: string): number {
  const words1 = new Set(str1.toLowerCase().split(/\s+/));
  const words2 = new Set(str2.toLowerCase().split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return union.size > 0 ? intersection.size / union.size : 0;
}

/**
 * Extracts key entities from text (simple keyword extraction)
 */
function extractKeyEntities(text: string): string[] {
  // Extract capitalized words/phrases (likely entities)
  const entities = text.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g) || [];
  // Filter out common words and keep only meaningful entities
  const commonWords = new Set(['The', 'This', 'That', 'These', 'Those', 'A', 'An']);
  return entities
    .filter(e => !commonWords.has(e) && e.length > 2)
    .slice(0, 10); // Limit to top 10
}

/**
 * Checks if two items are likely duplicates
 */
function areDuplicates(
  item1: { url: string; title: string; publishedAt: Date; entities: string[] },
  item2: { url: string; title: string; publishedAt: Date; entities: string[] }
): boolean {
  // Exact URL match (normalized)
  if (normalizeUrl(item1.url) === normalizeUrl(item2.url)) {
    return true;
  }
  
  // Similarity check: title + entities + date window
  const titleSimilarity = calculateSimilarity(item1.title, item2.title);
  const entityOverlap = new Set([...item1.entities, ...item2.entities]).size < item1.entities.length + item2.entities.length - 1;
  const dateDiff = Math.abs(differenceInDays(item1.publishedAt, item2.publishedAt));
  
  // High similarity threshold
  if (titleSimilarity > 0.7 && entityOverlap && dateDiff <= 7) {
    return true;
  }
  
  return false;
}

/**
 * Processes raw items into canonical items with deduplication and relevance filtering
 */
export async function processDeduplication(): Promise<{ processed: number; duplicates: number; filtered: number }> {
  const result = { processed: 0, duplicates: 0, filtered: 0 };
  
  // Get unprocessed raw items
  const { data: rawItems, error: fetchError } = await supabaseAdmin
    .from('raw_items')
    .select(`
      *,
      sources!inner(name)
    `)
    .order('published_at', { ascending: false });
  
  if (fetchError) {
    throw new Error(`Failed to fetch raw items: ${fetchError.message}`);
  }
  
  if (!rawItems || rawItems.length === 0) {
    return result;
  }
  
  // Get existing canonical items for comparison
  const { data: existingCanonical, error: canonicalError } = await supabaseAdmin
    .from('canonical_items')
    .select('*')
    .order('published_at', { ascending: false })
    .limit(1000); // Check against recent items
  
  if (canonicalError) {
    throw new Error(`Failed to fetch canonical items: ${canonicalError.message}`);
  }
  
  // Process each raw item
  for (const rawItem of rawItems) {
    try {
      // Check if already processed
      const { data: existing } = await supabaseAdmin
        .from('canonical_items')
        .select('id')
        .eq('raw_item_id', rawItem.id)
        .maybeSingle();
      
      if (existing) {
        continue; // Already processed
      }

      // RELEVANCE FILTER: Check if content is relevant to real estate BEFORE processing
      const relevanceCheck = isRelevantToRealEstate(rawItem.title, rawItem.snippet || '');

      if (!relevanceCheck.isRelevant) {
        console.log(`Filtered out: "${rawItem.title}" - ${relevanceCheck.reason}`);

        // Mark as filtered by creating canonical item as duplicate of itself (filtered)
        await supabaseAdmin
          .from('canonical_items')
          .insert({
            raw_item_id: rawItem.id,
            canonical_url: normalizeUrl(rawItem.url),
            title: rawItem.title,
            published_at: rawItem.published_at,
            source_name: (rawItem as any).sources?.name || 'Unknown',
            duplicate_of: 'filtered', // Special marker for filtered items
          });

        result.filtered++;
        continue;
      }

      console.log(`Relevant (score ${relevanceCheck.score}): "${rawItem.title}" - ${relevanceCheck.reason}`);

      const publishedAt = rawItem.published_at ? parseISO(rawItem.published_at) : new Date();
      const entities = extractKeyEntities(`${rawItem.title} ${rawItem.snippet || ''}`);
      
      // Check against existing canonical items
      let duplicateOf: string | null = null;
      
      for (const canonical of existingCanonical || []) {
        const canonicalPublishedAt = parseISO(canonical.published_at);
        const canonicalEntities = extractKeyEntities(canonical.title);
        
        if (areDuplicates(
          { url: rawItem.url, title: rawItem.title, publishedAt, entities },
          { url: canonical.canonical_url, title: canonical.title, publishedAt: canonicalPublishedAt, entities: canonicalEntities }
        )) {
          duplicateOf = canonical.id;
          break;
        }
      }
      
      // Create canonical item
      const { error: insertError } = await supabaseAdmin
        .from('canonical_items')
        .insert({
          raw_item_id: rawItem.id,
          canonical_url: normalizeUrl(rawItem.url),
          title: rawItem.title,
          published_at: publishedAt.toISOString(),
          source_name: (rawItem as any).sources?.name || 'Unknown',
          duplicate_of: duplicateOf,
        });
      
      if (insertError) {
        console.error(`Failed to create canonical item: ${insertError.message}`);
        continue;
      }
      
      if (duplicateOf) {
        result.duplicates++;
      } else {
        result.processed++;
      }
    } catch (error: any) {
      console.error(`Error processing raw item ${rawItem.id}: ${error.message}`);
    }
  }
  
  return result;
}

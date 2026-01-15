import { supabaseAdmin } from '@/lib/supabase/service';
import { Property, Enrichment, Score } from '@/lib/types/database';
import { differenceInDays, parseISO } from 'date-fns';

/**
 * Normalizes location strings for matching
 */
function normalizeLocation(location: string): string {
  return location
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Checks if locations match (fuzzy matching)
 */
function locationsMatch(loc1: string, loc2: string): boolean {
  const norm1 = normalizeLocation(loc1);
  const norm2 = normalizeLocation(loc2);
  
  // Exact match
  if (norm1 === norm2) return true;
  
  // Contains match
  if (norm1.includes(norm2) || norm2.includes(norm1)) return true;
  
  // Word overlap (at least 2 words match)
  const words1 = new Set(norm1.split(/\s+/));
  const words2 = new Set(norm2.split(/\s+/));
  const overlap = [...words1].filter(w => words2.has(w) && w.length > 2);
  
  return overlap.length >= 2;
}

/**
 * Matches enrichment to properties and calculates scores
 */
export async function matchAndScore(canonicalItemId: string): Promise<void> {
  // Get enrichment
  const { data: enrichment, error: enrichError } = await supabaseAdmin
    .from('enrichments')
    .select('*')
    .eq('canonical_item_id', canonicalItemId)
    .single();
  
  if (enrichError || !enrichment) {
    throw new Error(`Enrichment not found for item: ${canonicalItemId}`);
  }
  
  // Get canonical item for published date
  const { data: canonicalItem } = await supabaseAdmin
    .from('canonical_items')
    .select('published_at, canonical_url')
    .eq('id', canonicalItemId)
    .single();
  
  // Get all properties
  const { data: properties, error: propsError } = await supabaseAdmin
    .from('properties')
    .select('*');
  
  if (propsError) {
    throw new Error(`Failed to fetch properties: ${propsError.message}`);
  }
  
  const matchedPropertyIds: string[] = [];
  const matchReasons: string[] = [];
  let relevanceScore = 0;
  let impactScore = 0;
  let urgencyScore = 0;
  
  const locations = (enrichment.locations_json as string[]) || [];
  const entities = enrichment.entities_json || {};
  
  // Match against each property
  for (const property of properties || []) {
    let matched = false;
    let reason = '';
    
    // 1. Exact postcode match (highest priority)
    if (property.postcode) {
      const postcodeNorm = normalizeLocation(property.postcode);
      if (locations.some(loc => normalizeLocation(loc).includes(postcodeNorm) || postcodeNorm.includes(normalizeLocation(loc)))) {
        matched = true;
        reason = `Postcode match: ${property.postcode}`;
        relevanceScore = Math.max(relevanceScore, 5);
        impactScore = Math.max(impactScore, 4);
      }
    }
    
    // 2. Town/county match
    if (!matched) {
      if (property.town && locations.some(loc => locationsMatch(loc, property.town!))) {
        matched = true;
        reason = `Town match: ${property.town}`;
        relevanceScore = Math.max(relevanceScore, 4);
        impactScore = Math.max(impactScore, 3);
      } else if (property.county && locations.some(loc => locationsMatch(loc, property.county!))) {
        matched = true;
        reason = `County match: ${property.county}`;
        relevanceScore = Math.max(relevanceScore, 3);
        impactScore = Math.max(impactScore, 2);
      }
    }
    
    // 3. Keyword/watchlist match (tier 2)
    if (!matched) {
      // Check for council names, legislation, infrastructure projects
      const councils = (entities.councils as string[]) || [];
      const legislation = (entities.legislation as string[]) || [];
      const projects = (entities.projects as string[]) || [];
      
      // If any of these exist, it's potentially relevant
      if (councils.length > 0 || legislation.length > 0 || projects.length > 0) {
        // Check proximity to property location
        const hasProximity = property.county && locations.some(loc => 
          normalizeLocation(loc).includes(normalizeLocation(property.county!)) ||
          normalizeLocation(property.county!).includes(normalizeLocation(loc))
        );
        
        if (hasProximity) {
          matched = true;
          reason = `Keyword match with location proximity`;
          relevanceScore = Math.max(relevanceScore, 2);
          impactScore = Math.max(impactScore, 2);
        }
      }
    }
    
    if (matched) {
      matchedPropertyIds.push(property.id);
      matchReasons.push(reason);
    }
  }
  
  // Calculate impact score based on category and entities
  if (impactScore === 0) {
    // Base impact from category
    const highImpactCategories = ['rates_finance', 'regulation_tax', 'planning_development'];
    if (highImpactCategories.includes(enrichment.category)) {
      impactScore = 3;
    } else {
      impactScore = 1;
    }
    
    // Boost if has official indicators
    const hasOfficialIndicator = 
      (entities.councils && (entities.councils as string[]).length > 0) ||
      (entities.legislation && (entities.legislation as string[]).length > 0) ||
      (entities.projects && (entities.projects as string[]).length > 0) ||
      (canonicalItem?.canonical_url?.includes('.gov.uk') || false);
    
    if (hasOfficialIndicator && matchedPropertyIds.length > 0) {
      impactScore = Math.min(impactScore + 2, 5);
    }
  }
  
  // Calculate urgency score
  if (canonicalItem?.published_at) {
    const daysAgo = differenceInDays(new Date(), parseISO(canonicalItem.published_at));
    if (daysAgo === 0) urgencyScore = 5;
    else if (daysAgo <= 1) urgencyScore = 4;
    else if (daysAgo <= 3) urgencyScore = 3;
    else if (daysAgo <= 7) urgencyScore = 2;
    else urgencyScore = 1;
  } else {
    urgencyScore = 1;
  }
  
  // Boost urgency for high-impact categories
  if (impactScore >= 4 && ['rates_finance', 'regulation_tax'].includes(enrichment.category)) {
    urgencyScore = Math.min(urgencyScore + 1, 5);
  }
  
  // Ensure relevance is at least 1 if matched
  if (matchedPropertyIds.length > 0 && relevanceScore === 0) {
    relevanceScore = 1;
  }
  
  // Insert or update score
  const { error: scoreError } = await supabaseAdmin
    .from('scores')
    .upsert({
      canonical_item_id: canonicalItemId,
      relevance_score: relevanceScore,
      impact_score: impactScore,
      urgency_score: urgencyScore,
      matched_property_ids: matchedPropertyIds,
      match_reasons: matchReasons,
    }, {
      onConflict: 'canonical_item_id',
    });
  
  if (scoreError) {
    throw new Error(`Failed to save score: ${scoreError.message}`);
  }
  
  // Set initial status
  const { data: existingStatus } = await supabaseAdmin
    .from('statuses')
    .select('id')
    .eq('canonical_item_id', canonicalItemId)
    .maybeSingle();
  
  if (!existingStatus) {
    await supabaseAdmin
      .from('statuses')
      .insert({
        canonical_item_id: canonicalItemId,
        status: 'new',
      });
  }
}

/**
 * Processes all pending items for matching and scoring
 */
export async function processAllPendingScoring(): Promise<{ processed: number; errors: number }> {
  const result = { processed: 0, errors: 0 };
  
  // Get enriched items without scores
  const { data: enrichments, error } = await supabaseAdmin
    .from('enrichments')
    .select('canonical_item_id')
    .order('created_at', { ascending: false })
    .limit(100);
  
  if (error) {
    throw new Error(`Failed to fetch enrichments: ${error.message}`);
  }
  
  // Get existing scores
  const { data: existingScores } = await supabaseAdmin
    .from('scores')
    .select('canonical_item_id');
  
  const scoredIds = new Set((existingScores || []).map(s => s.canonical_item_id));
  
  for (const enrichment of enrichments || []) {
    if (scoredIds.has(enrichment.canonical_item_id)) {
      continue;
    }
    
    try {
      await matchAndScore(enrichment.canonical_item_id);
      result.processed++;
    } catch (error: any) {
      console.error(`Error scoring item ${enrichment.canonical_item_id}: ${error.message}`);
      result.errors++;
    }
  }
  
  return result;
}

/**
 * Checks if item should trigger alert
 */
export function shouldAlert(relevanceScore: number, impactScore: number, urgencyScore: number): boolean {
  return (impactScore >= 4 && relevanceScore >= 3) || urgencyScore >= 4;
}

import Parser from 'rss-parser';
import { createHash } from 'crypto';
import { supabaseAdmin } from '@/lib/supabase/service';
import { RawItem, Source } from '@/lib/types/database';

const parser = new Parser({
  timeout: 10000,
  customFields: {
    item: ['content:encoded', 'media:content'],
  },
});

/**
 * Normalizes URL by removing tracking parameters and fragments
 */
export function normalizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    // Remove common tracking parameters
    const trackingParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'ref',
      'source',
      'fbclid',
      'gclid',
      '_ga',
    ];
    
    trackingParams.forEach(param => urlObj.searchParams.delete(param));
    urlObj.hash = ''; // Remove fragment
    
    return urlObj.toString();
  } catch {
    return url;
  }
}

/**
 * Generates hash for deduplication
 */
export function generateHash(url: string, title: string, publishedAt?: Date): string {
  const normalizedUrl = normalizeUrl(url);
  const normalizedTitle = title.trim().toLowerCase();
  const dateStr = publishedAt ? publishedAt.toISOString().split('T')[0] : '';
  
  const content = `${normalizedUrl}|${normalizedTitle}|${dateStr}`;
  return createHash('sha256').update(content).digest('hex');
}

/**
 * Fetches and parses RSS feed
 */
export async function fetchRssFeed(feedUrl: string): Promise<any[]> {
  try {
    const feed = await parser.parseURL(feedUrl);
    return feed.items || [];
  } catch (error: any) {
    throw new Error(`Failed to fetch RSS feed ${feedUrl}: ${error.message}`);
  }
}

/**
 * Ingests items from RSS feed
 */
export async function ingestRssFeed(sourceId: string): Promise<{ imported: number; errors: string[] }> {
  const result = { imported: 0, errors: [] as string[] };
  
  // Get source
  const { data: source, error: sourceError } = await supabaseAdmin
    .from('sources')
    .select('*')
    .eq('id', sourceId)
    .single();
  
  if (sourceError || !source) {
    throw new Error(`Source not found: ${sourceId}`);
  }
  
  if (!source.enabled || !source.url) {
    return result;
  }
  
  try {
    // Fetch feed
    const items = await fetchRssFeed(source.url);
    
    // Process each item
    for (const item of items) {
      try {
        const url = item.link || item.guid || '';
        const title = item.title || 'Untitled';
        const snippet = item.contentSnippet || item.content || item.description || '';
        const publishedAt = item.pubDate ? new Date(item.pubDate) : new Date();
        
        if (!url || !title) {
          result.errors.push(`Skipping item: missing URL or title`);
          continue;
        }
        
        // Generate hash
        const hash = generateHash(url, title, publishedAt);
        
        // Check if already exists
        const { data: existing } = await supabaseAdmin
          .from('raw_items')
          .select('id')
          .eq('hash', hash)
          .maybeSingle();
        
        if (existing) {
          continue; // Skip duplicates
        }
        
        // Insert raw item
        const { error: insertError } = await supabaseAdmin
          .from('raw_items')
          .insert({
            source_id: sourceId,
            url: normalizeUrl(url),
            title: title.trim(),
            snippet: snippet.substring(0, 1000), // Limit length
            published_at: publishedAt.toISOString(),
            hash,
            raw_data: item,
          });
        
        if (insertError) {
          result.errors.push(`Failed to insert item: ${insertError.message}`);
          continue;
        }
        
        result.imported++;
      } catch (error: any) {
        result.errors.push(`Error processing item: ${error.message}`);
      }
    }
  } catch (error: any) {
    result.errors.push(`Feed ingestion failed: ${error.message}`);
  }
  
  return result;
}

/**
 * Ingests all enabled RSS feeds
 */
export async function ingestAllFeeds(): Promise<Record<string, { imported: number; errors: string[] }>> {
  const results: Record<string, { imported: number; errors: string[] }> = {};
  
  const { data: sources, error } = await supabaseAdmin
    .from('sources')
    .select('*')
    .eq('type', 'RSS')
    .eq('enabled', true);
  
  if (error) {
    throw new Error(`Failed to fetch sources: ${error.message}`);
  }
  
  for (const source of sources || []) {
    try {
      results[source.id] = await ingestRssFeed(source.id);
    } catch (error: any) {
      results[source.id] = { imported: 0, errors: [error.message] };
    }
  }
  
  return results;
}

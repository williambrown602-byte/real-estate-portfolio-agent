import { Resend } from 'resend';
import { supabaseAdmin } from '@/lib/supabase/service';
import { shouldAlert } from './matching-scoring';
import { format, formatDistanceToNow } from 'date-fns';

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Sends alert email for high-impact item
 */
export async function sendAlert(canonicalItemId: string): Promise<void> {
  // Check if already sent
  const { data: existing } = await supabaseAdmin
    .from('notifications')
    .select('id')
    .eq('canonical_item_id', canonicalItemId)
    .eq('type', 'alert')
    .maybeSingle();
  
  if (existing) {
    return; // Already sent
  }
  
  // Get item with enrichment and score
  const { data: item, error } = await supabaseAdmin
    .from('canonical_items')
    .select(`
      *,
      enrichments(*),
      scores(*),
      statuses(status)
    `)
    .eq('id', canonicalItemId)
    .single();
  
  if (error || !item) {
    throw new Error(`Item not found: ${canonicalItemId}`);
  }
  
  const enrichment = (item as any).enrichments;
  const score = (item as any).scores;
  
  if (!enrichment || !score) {
    return; // Not ready for alert
  }
  
  // Check alert threshold
  if (!shouldAlert(score.relevance_score, score.impact_score, score.urgency_score)) {
    return;
  }
  
  // Get user settings
  const { data: settings } = await supabaseAdmin
    .from('user_settings')
    .select('*')
    .limit(1)
    .maybeSingle();
  
  const emailAddress = settings?.email_address || process.env.NOTIFICATION_EMAIL_TO;
  
  if (!emailAddress) {
    console.warn('No email address configured for alerts');
    return;
  }
  
  // Get matched properties
  const matchedPropertyIds = score.matched_property_ids || [];
  let propertiesInfo = '';
  
  if (matchedPropertyIds.length > 0) {
    const { data: properties } = await supabaseAdmin
      .from('properties')
      .select('nickname, postcode, town')
      .in('id', matchedPropertyIds);
    
    propertiesInfo = '\n\nAffected Properties:\n' + (properties || [])
      .map(p => `- ${p.nickname} (${p.postcode || p.town || 'Unknown location'})`)
      .join('\n');
  }
  
  // Build email
  const subject = `🚨 Alert: ${enrichment.category.replace(/_/g, ' ').toUpperCase()} - ${item.title.substring(0, 60)}`;
  
  const body = `
${item.title}

${enrichment.summary}

Why it matters: ${enrichment.why_it_matters}

${enrichment.suggested_action ? `Suggested action: ${enrichment.suggested_action}` : ''}

Impact: ${score.impact_score}/5 | Relevance: ${score.relevance_score}/5 | Urgency: ${score.urgency_score}/5
${propertiesInfo}

Read more: ${item.canonical_url}

Published: ${format(new Date(item.published_at), 'PPpp')}
  `.trim();
  
  try {
    await resend.emails.send({
      from: process.env.NOTIFICATION_EMAIL_FROM || 'alerts@realestateagent.com',
      to: emailAddress,
      subject,
      text: body,
    });
    
    // Record notification
    await supabaseAdmin
      .from('notifications')
      .insert({
        canonical_item_id: canonicalItemId,
        type: 'alert',
        recipient_email: emailAddress,
        subject,
        body_text: body,
      });
  } catch (error: any) {
    console.error(`Failed to send alert: ${error.message}`);
    throw error;
  }
}

/**
 * Sends daily digest
 */
export async function sendDailyDigest(): Promise<void> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get items from last 24 hours
  const { data: items, error } = await supabaseAdmin
    .from('canonical_items')
    .select(`
      *,
      enrichments(*),
      scores(*)
    `)
    .gte('published_at', today.toISOString())
    .order('published_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to fetch items: ${error.message}`);
  }
  
  if (!items || items.length === 0) {
    return; // No items to digest
  }
  
  // Filter items with scores
  const scoredItems = items
    .filter((item: any) => item.scores && item.enrichments)
    .map((item: any) => ({
      ...item,
      score: item.scores,
      enrichment: item.enrichments,
    }))
    .sort((a: any, b: any) => b.score.impact_score - a.score.impact_score);
  
  if (scoredItems.length === 0) {
    return;
  }
  
  // Get user settings
  const { data: settings } = await supabaseAdmin
    .from('user_settings')
    .select('*')
    .limit(1)
    .maybeSingle();
  
  const emailAddress = settings?.email_address || process.env.NOTIFICATION_EMAIL_TO;
  
  if (!emailAddress) {
    return;
  }
  
  // Group by category
  const byCategory: Record<string, any[]> = {};
  for (const item of scoredItems) {
    const category = item.enrichment.category;
    if (!byCategory[category]) {
      byCategory[category] = [];
    }
    byCategory[category].push(item);
  }
  
  // Build email
  const subject = `📊 Daily Digest: ${scoredItems.length} new signals`;
  
  let body = `Daily Portfolio Intelligence Digest\n${format(today, 'EEEE, MMMM d, yyyy')}\n\n`;
  body += `Total signals: ${scoredItems.length}\n\n`;
  
  // Top items by impact
  const topItems = scoredItems.slice(0, 5);
  body += 'Top Items by Impact:\n';
  for (const item of topItems) {
    body += `\n• ${item.title}\n`;
    body += `  ${item.enrichment.summary}\n`;
    body += `  Impact: ${item.score.impact_score}/5 | Relevance: ${item.score.relevance_score}/5\n`;
    body += `  ${item.canonical_url}\n`;
  }
  
  body += '\n\nBy Category:\n';
  for (const [category, categoryItems] of Object.entries(byCategory)) {
    body += `\n${category.replace(/_/g, ' ').toUpperCase()} (${categoryItems.length}):\n`;
    for (const item of categoryItems.slice(0, 3)) {
      body += `  • ${item.title}\n`;
    }
  }
  
  try {
    await resend.emails.send({
      from: process.env.NOTIFICATION_EMAIL_FROM || 'digest@realestateagent.com',
      to: emailAddress,
      subject,
      text: body,
    });
    
    // Record notification
    await supabaseAdmin
      .from('notifications')
      .insert({
        canonical_item_id: scoredItems[0].id, // Reference first item
        type: 'digest_daily',
        recipient_email: emailAddress,
        subject,
        body_text: body,
        metadata: { item_count: scoredItems.length },
      });
  } catch (error: any) {
    console.error(`Failed to send daily digest: ${error.message}`);
  }
}

/**
 * Sends weekly digest with trends
 */
export async function sendWeeklyDigest(): Promise<void> {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  
  // Get items from last week
  const { data: items } = await supabaseAdmin
    .from('canonical_items')
    .select(`
      *,
      enrichments(*),
      scores(*)
    `)
    .gte('published_at', weekAgo.toISOString())
    .order('published_at', { ascending: false });
  
  if (!items || items.length === 0) {
    return;
  }
  
  const scoredItems = items
    .filter((item: any) => item.scores && item.enrichments)
    .map((item: any) => ({
      ...item,
      score: item.scores,
      enrichment: item.enrichments,
    }));
  
  // Get user settings
  const { data: settings } = await supabaseAdmin
    .from('user_settings')
    .select('*')
    .limit(1)
    .maybeSingle();
  
  const emailAddress = settings?.email_address || process.env.NOTIFICATION_EMAIL_TO;
  
  if (!emailAddress) {
    return;
  }
  
  // Calculate trends
  const byCategory: Record<string, number> = {};
  const byLocation: Record<string, number> = {};
  
  for (const item of scoredItems) {
    const category = item.enrichment.category;
    byCategory[category] = (byCategory[category] || 0) + 1;
    
    const locations = item.enrichment.locations_json || [];
    for (const loc of locations) {
      byLocation[loc] = (byLocation[loc] || 0) + 1;
    }
  }
  
  // Build email
  const subject = `📈 Weekly Trends: ${scoredItems.length} signals this week`;
  
  let body = `Weekly Portfolio Intelligence Trends\n${format(new Date(), 'MMMM d, yyyy')}\n\n`;
  body += `Total signals: ${scoredItems.length}\n\n`;
  
  body += 'Top Categories:\n';
  const topCategories = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  for (const [category, count] of topCategories) {
    body += `  • ${category.replace(/_/g, ' ')}: ${count}\n`;
  }
  
  body += '\nTop Locations:\n';
  const topLocations = Object.entries(byLocation)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  for (const [location, count] of topLocations) {
    body += `  • ${location}: ${count}\n`;
  }
  
  try {
    await resend.emails.send({
      from: process.env.NOTIFICATION_EMAIL_FROM || 'digest@realestateagent.com',
      to: emailAddress,
      subject,
      text: body,
    });
    
    await supabaseAdmin
      .from('notifications')
      .insert({
        canonical_item_id: scoredItems[0]?.id || '',
        type: 'digest_weekly',
        recipient_email: emailAddress,
        subject,
        body_text: body,
        metadata: { item_count: scoredItems.length },
      });
  } catch (error: any) {
    console.error(`Failed to send weekly digest: ${error.message}`);
  }
}

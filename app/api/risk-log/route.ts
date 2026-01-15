import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const searchParams = request.nextUrl.searchParams;
  
  const category = searchParams.get('category');
  const status = searchParams.get('status');
  const minImpact = searchParams.get('minImpact');
  const propertyId = searchParams.get('propertyId');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const limit = parseInt(searchParams.get('limit') || '100');
  
  let query = supabase
    .from('canonical_items')
    .select(`
      *,
      enrichments(*),
      scores(*),
      statuses(*)
    `)
    .order('published_at', { ascending: false })
    .limit(limit);
  
  if (category) {
    query = query.eq('enrichments.category', category);
  }
  
  if (status) {
    query = query.eq('statuses.status', status);
  }
  
  if (minImpact) {
    query = query.gte('scores.impact_score', parseInt(minImpact));
  }
  
  if (startDate) {
    query = query.gte('published_at', startDate);
  }
  
  if (endDate) {
    query = query.lte('published_at', endDate);
  }
  
  const { data, error } = await query;
  
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  
  // Filter by property if needed (client-side for now due to JSONB)
  let filtered = data || [];
  if (propertyId) {
    filtered = filtered.filter((item: any) => 
      item.scores?.matched_property_ids?.includes(propertyId)
    );
  }
  
  return NextResponse.json(filtered);
}

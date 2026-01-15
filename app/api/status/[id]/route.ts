import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await params;
  const body = await request.json();
  
  const { data, error } = await supabase
    .from('statuses')
    .upsert({
      canonical_item_id: id,
      status: body.status,
      notes: body.notes || null,
    }, {
      onConflict: 'canonical_item_id',
    })
    .select()
    .single();
  
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  
  return NextResponse.json(data);
}

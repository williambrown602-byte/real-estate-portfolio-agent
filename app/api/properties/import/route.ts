import { NextRequest, NextResponse } from 'next/server';
import { importPropertiesFromExcel } from '@/lib/utils/excel-import';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    
    const options = {
      skipDuplicates: formData.get('skipDuplicates') === 'true',
      updateExisting: formData.get('updateExisting') === 'true',
    };
    
    const result = await importPropertiesFromExcel(file, options);
    
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

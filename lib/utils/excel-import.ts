import * as XLSX from 'xlsx';
import { Property, PropertyStrategy } from '@/lib/types/database';
import { supabaseAdmin } from '@/lib/supabase/service';

interface ExcelRow {
  [key: string]: any;
}

interface ImportResult {
  success: number;
  errors: string[];
  skipped: number;
}

/**
 * Maps Excel column names to property fields
 * Supports common variations of column names
 */
const columnMappings: Record<string, keyof Property> = {
  // Nickname/Name
  nickname: 'nickname',
  name: 'nickname',
  property_name: 'nickname',
  property: 'nickname',
  address_nickname: 'nickname',
  
  // Postcode
  postcode: 'postcode',
  post_code: 'postcode',
  postal_code: 'postcode',
  zip: 'postcode',
  
  // Town
  town: 'town',
  city: 'town',
  location: 'town',
  
  // County
  county: 'county',
  region: 'county',
  state: 'county',
  
  // Strategy
  strategy: 'strategy',
  property_type: 'strategy',
  type: 'strategy',
  investment_type: 'strategy',
  
  // Tenant
  tenant_name: 'tenant_name',
  tenant: 'tenant_name',
  tenant_name_name: 'tenant_name',
  occupier: 'tenant_name',
  
  tenant_type: 'tenant_type',
  tenant_category: 'tenant_type',
  
  // Lender/Mortgage
  lender: 'lender',
  mortgage_lender: 'lender',
  bank: 'lender',
  
  mortgage_type: 'mortgage_type',
  mortgage: 'mortgage_type',
  
  renewal_date: 'renewal_date',
  mortgage_renewal: 'renewal_date',
  renewal: 'renewal_date',
  
  // Notes
  notes: 'notes',
  note: 'notes',
  comments: 'notes',
  remarks: 'notes',
};

/**
 * Normalizes column names for matching
 */
function normalizeColumnName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[_\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

/**
 * Maps Excel row to Property object
 */
function mapRowToProperty(row: ExcelRow, headers: string[]): Partial<Property> {
  const property: Partial<Property> = {};
  
  // Create a normalized lookup map
  const normalizedHeaders: Record<string, string> = {};
  headers.forEach(header => {
    normalizedHeaders[normalizeColumnName(header)] = header;
  });
  
  // Map each known field
  Object.entries(columnMappings).forEach(([excelKey, propertyKey]) => {
    const normalizedKey = normalizeColumnName(excelKey);
    const actualHeader = normalizedHeaders[normalizedKey];
    
    if (actualHeader && row[actualHeader] !== undefined && row[actualHeader] !== null && row[actualHeader] !== '') {
      let value: any = row[actualHeader];
      
      // Type conversions
      if (propertyKey === 'strategy') {
        const strategyMap: Record<string, PropertyStrategy> = {
          'btl': 'BTL',
          'buy to let': 'BTL',
          'hmo': 'HMO',
          'house in multiple occupation': 'HMO',
          'sa': 'SA',
          'serviced accommodation': 'SA',
          'other': 'Other',
        };
        const normalized = String(value).toLowerCase().trim();
        value = strategyMap[normalized] || 'Other';
      } else if (propertyKey === 'renewal_date') {
        // Handle Excel date serial numbers or date strings
        if (typeof value === 'number') {
          // Excel date serial number
          const excelEpoch = new Date(1899, 11, 30);
          const date = new Date(excelEpoch.getTime() + value * 86400000);
          value = date.toISOString().split('T')[0];
        } else if (value instanceof Date) {
          value = value.toISOString().split('T')[0];
        } else {
          value = String(value).trim();
        }
      } else {
        value = String(value).trim();
      }
      
      (property as any)[propertyKey] = value;
    }
  });
  
  return property;
}

/**
 * Validates a property before import
 */
function validateProperty(property: Partial<Property>): { valid: boolean; error?: string } {
  if (!property.nickname || property.nickname.trim() === '') {
    return { valid: false, error: 'Missing required field: nickname' };
  }
  
  // At least one location field should be present
  if (!property.postcode && !property.town && !property.county) {
    return { valid: false, error: 'Missing location: need at least postcode, town, or county' };
  }
  
  return { valid: true };
}

/**
 * Imports properties from Excel file
 */
export async function importPropertiesFromExcel(
  file: File | Buffer,
  options: { skipDuplicates?: boolean; updateExisting?: boolean } = {}
): Promise<ImportResult> {
  const result: ImportResult = {
    success: 0,
    errors: [],
    skipped: 0,
  };
  
  try {
    // Read Excel file
    const buffer = file instanceof File ? await file.arrayBuffer() : file;
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    
    // Get first sheet
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new Error('Excel file has no sheets');
    }
    
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<ExcelRow>(worksheet);
    
    if (rows.length === 0) {
      throw new Error('Excel file has no data rows');
    }
    
    // Get headers
    const headers = Object.keys(rows[0]);
    
    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = i + 2; // +2 because Excel is 1-indexed and has header row
      
      try {
        const propertyData = mapRowToProperty(row, headers);
        
        // Validate
        const validation = validateProperty(propertyData);
        if (!validation.valid) {
          result.errors.push(`Row ${rowNumber}: ${validation.error}`);
          continue;
        }
        
        // Check for duplicates if skipDuplicates is enabled
        if (options.skipDuplicates) {
          const { data: existing } = await supabaseAdmin
            .from('properties')
            .select('id')
            .eq('nickname', propertyData.nickname)
            .maybeSingle();
          
          if (existing) {
            result.skipped++;
            continue;
          }
        }
        
        // Insert property
        const { error } = await supabaseAdmin
          .from('properties')
          .insert(propertyData);

        if (error) throw error;
        
        result.success++;
      } catch (error: any) {
        result.errors.push(`Row ${rowNumber}: ${error.message || 'Unknown error'}`);
      }
    }
    
    return result;
  } catch (error: any) {
    throw new Error(`Failed to import Excel file: ${error.message}`);
  }
}

/**
 * Generates a template Excel file for property import
 */
export function generatePropertyTemplate(): Buffer {
  const template = [
    {
      nickname: 'Property 1',
      postcode: 'SW1A 1AA',
      town: 'London',
      county: 'Greater London',
      strategy: 'BTL',
      tenant_name: 'John Smith',
      tenant_type: 'Professional',
      notes: 'Example property',
      lender: 'Bank Name',
      mortgage_type: 'Fixed',
      renewal_date: '2025-12-31',
    },
  ];
  
  const worksheet = XLSX.utils.json_to_sheet(template);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Properties');
  
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

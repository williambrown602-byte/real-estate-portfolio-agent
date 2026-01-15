'use client';

import { useEffect, useState, useRef } from 'react';
import Navigation from '@/components/Navigation';
import { Property } from '@/lib/types/database';
import Link from 'next/link';

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    fetchProperties();
  }, []);
  
  const fetchProperties = async () => {
    const response = await fetch('/api/properties');
    const data = await response.json();
    setProperties(data);
    setLoading(false);
  };
  
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setImporting(true);
    setImportResult(null);
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('skipDuplicates', 'true');
    formData.append('updateExisting', 'true');
    
    try {
      const response = await fetch('/api/properties/import', {
        method: 'POST',
        body: formData,
      });
      
      const result = await response.json();
      setImportResult(result);
      
      if (result.success > 0) {
        fetchProperties();
      }
    } catch (error: any) {
      setImportResult({ error: error.message });
    } finally {
      setImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  
  const deleteProperty = async (id: string) => {
    if (!confirm('Are you sure you want to delete this property?')) return;
    
    await fetch(`/api/properties/${id}`, { method: 'DELETE' });
    fetchProperties();
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Properties</h2>
            <div className="flex gap-3">
              <label className="cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Import Excel
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleImport}
                  className="hidden"
                />
              </label>
              <Link
                href="/properties/new"
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                Add Property
              </Link>
            </div>
          </div>
          
          {importing && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded">
              Importing properties...
            </div>
          )}
          
          {importResult && (
            <div className={`mb-4 p-4 border rounded ${
              importResult.error
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-green-50 border-green-200 text-green-800'
            }`}>
              {importResult.error ? (
                <p>Error: {importResult.error}</p>
              ) : (
                <div>
                  <p>
                    Import complete: {importResult.success} imported, {importResult.skipped} skipped.
                  </p>
                  {importResult.errors?.length > 0 && (
                    <div className="mt-3">
                      <p className="font-semibold">Errors ({importResult.errors.length}):</p>
                      <ul className="list-disc list-inside mt-2 text-sm max-h-60 overflow-y-auto">
                        {importResult.errors.map((err: string, idx: number) => (
                          <li key={idx} className="text-red-700">{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          
          {loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : properties.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">No properties yet</p>
              <p className="text-sm text-gray-400">
                Import from Excel or add manually to get started
              </p>
            </div>
          ) : (
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              <ul className="divide-y divide-gray-200">
                {properties.map((property) => (
                  <li key={property.id}>
                    <div className="px-4 py-4 sm:px-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-medium text-gray-900">
                            {property.nickname}
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-500">
                            {property.postcode && (
                              <span>📍 {property.postcode}</span>
                            )}
                            {property.town && (
                              <span>{property.town}</span>
                            )}
                            {property.county && (
                              <span>{property.county}</span>
                            )}
                            {property.strategy && (
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                                {property.strategy}
                              </span>
                            )}
                            {property.tenant_name && (
                              <span>👤 {property.tenant_name}</span>
                            )}
                          </div>
                          {property.notes && (
                            <p className="mt-2 text-sm text-gray-600">{property.notes}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Link
                            href={`/properties/${property.id}`}
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            View
                          </Link>
                          <button
                            onClick={() => deleteProperty(property.id)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

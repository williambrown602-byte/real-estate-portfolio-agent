'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { Property } from '@/lib/types/database';
import { format } from 'date-fns';
import Link from 'next/link';

export default function PropertyDetail() {
  const params = useParams();
  const id = params.id as string;
  const [property, setProperty] = useState<Property | null>(null);
  const [signals, setSignals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (id) {
      fetchProperty();
      fetchSignals();
    }
  }, [id]);
  
  const fetchProperty = async () => {
    const response = await fetch(`/api/properties/${id}`);
    const data = await response.json();
    setProperty(data);
  };
  
  const fetchSignals = async () => {
    const response = await fetch(`/api/risk-log?propertyId=${id}`);
    const data = await response.json();
    setSignals(data);
    setLoading(false);
  };
  
  if (!property) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="text-center py-12">Loading...</div>
        </main>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <Link href="/properties" className="text-blue-600 hover:text-blue-800 text-sm mb-4 inline-block">
            ← Back to Properties
          </Link>
          
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">{property.nickname}</h2>
            
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Location</h3>
                <div className="text-sm text-gray-900">
                  {property.postcode && <div>📍 {property.postcode}</div>}
                  {property.town && <div>{property.town}</div>}
                  {property.county && <div>{property.county}</div>}
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Strategy</h3>
                <div className="text-sm text-gray-900">
                  {property.strategy || 'Not specified'}
                </div>
              </div>
              
              {property.tenant_name && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Tenant</h3>
                  <div className="text-sm text-gray-900">
                    {property.tenant_name}
                    {property.tenant_type && ` (${property.tenant_type})`}
                  </div>
                </div>
              )}
              
              {property.lender && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Mortgage</h3>
                  <div className="text-sm text-gray-900">
                    {property.lender}
                    {property.mortgage_type && ` - ${property.mortgage_type}`}
                    {property.renewal_date && (
                      <div className="text-xs text-gray-500 mt-1">
                        Renewal: {format(new Date(property.renewal_date), 'PP')}
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {property.notes && (
                <div className="sm:col-span-2">
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Notes</h3>
                  <div className="text-sm text-gray-900">{property.notes}</div>
                </div>
              )}
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Related Signals ({signals.length})
            </h3>
            
            {loading ? (
              <div className="text-center py-8">Loading signals...</div>
            ) : signals.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No signals matched to this property yet
              </div>
            ) : (
              <div className="space-y-4">
                {signals.map((signal) => (
                  <div key={signal.id} className="bg-white shadow rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">
                      <a
                        href={signal.canonical_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-blue-600"
                      >
                        {signal.title}
                      </a>
                    </h4>
                    {signal.enrichments && (
                      <div className="text-sm text-gray-600 mb-2">
                        {signal.enrichments.summary}
                      </div>
                    )}
                    {signal.scores && (
                      <div className="flex gap-4 text-xs text-gray-500">
                        <span>Impact: {signal.scores.impact_score}/5</span>
                        <span>Relevance: {signal.scores.relevance_score}/5</span>
                        <span>Urgency: {signal.scores.urgency_score}/5</span>
                        <span>{format(new Date(signal.published_at), 'PP')}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

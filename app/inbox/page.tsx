'use client';

import { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import { format } from 'date-fns';
import Link from 'next/link';

type Status = 'new' | 'triaged' | 'dismissed' | 'actioned';

interface Signal {
  id: string;
  title: string;
  published_at: string;
  canonical_url: string;
  enrichments?: {
    category: string;
    summary: string;
    why_it_matters: string;
    suggested_action?: string;
  };
  scores?: {
    relevance_score: number;
    impact_score: number;
    urgency_score: number;
    matched_property_ids: string[];
  };
  statuses?: {
    status: Status;
    notes?: string;
  };
}

export default function Inbox() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [filter, setFilter] = useState<Status | 'all'>('new');
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchSignals();
  }, [filter]);
  
  const fetchSignals = async () => {
    setLoading(true);
    const status = filter === 'all' ? '' : filter;
    const response = await fetch(`/api/risk-log?status=${status}&limit=50`);
    const data = await response.json();
    setSignals(data);
    setLoading(false);
  };
  
  const updateStatus = async (id: string, status: Status, notes?: string) => {
    await fetch(`/api/status/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, notes }),
    });
    fetchSignals();
  };
  
  const getStatusColor = (status: Status) => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800';
      case 'triaged': return 'bg-yellow-100 text-yellow-800';
      case 'actioned': return 'bg-green-100 text-green-800';
      case 'dismissed': return 'bg-gray-100 text-gray-800';
    }
  };
  
  const getImpactColor = (score: number) => {
    if (score >= 4) return 'text-red-600 font-bold';
    if (score >= 3) return 'text-orange-600';
    return 'text-gray-600';
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Inbox</h2>
            <div className="flex gap-2">
              {(['all', 'new', 'triaged', 'dismissed', 'actioned'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-3 py-1 rounded text-sm font-medium ${
                    filter === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
          
          {loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : signals.length === 0 ? (
            <div className="text-center py-12 text-gray-500">No signals found</div>
          ) : (
            <div className="space-y-4">
              {signals.map((signal) => (
                <div key={signal.id} className="bg-white shadow rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        <a
                          href={signal.canonical_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-blue-600"
                        >
                          {signal.title}
                        </a>
                      </h3>
                      <p className="text-sm text-gray-500 mb-2">
                        {format(new Date(signal.published_at), 'PPpp')}
                      </p>
                      {signal.enrichments && (
                        <div className="space-y-2">
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Category:</span>{' '}
                            {signal.enrichments.category.replace(/_/g, ' ')}
                          </p>
                          <p className="text-sm text-gray-700">{signal.enrichments.summary}</p>
                          <p className="text-sm text-gray-600 italic">
                            {signal.enrichments.why_it_matters}
                          </p>
                          {signal.enrichments.suggested_action && (
                            <p className="text-sm text-blue-700 font-medium">
                              💡 {signal.enrichments.suggested_action}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="ml-4 flex flex-col items-end gap-2">
                      {signal.scores && (
                        <div className="text-right">
                          <div className="text-xs text-gray-500">Impact</div>
                          <div className={`text-lg ${getImpactColor(signal.scores.impact_score)}`}>
                            {signal.scores.impact_score}/5
                          </div>
                          <div className="text-xs text-gray-500 mt-1">Relevance</div>
                          <div className="text-sm text-gray-700">
                            {signal.scores.relevance_score}/5
                          </div>
                          <div className="text-xs text-gray-500 mt-1">Urgency</div>
                          <div className="text-sm text-gray-700">
                            {signal.scores.urgency_score}/5
                          </div>
                        </div>
                      )}
                      {signal.statuses && (
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(signal.statuses.status)}`}>
                          {signal.statuses.status}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => updateStatus(signal.id, 'triaged')}
                      className="px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200"
                    >
                      Mark Triaged
                    </button>
                    <button
                      onClick={() => updateStatus(signal.id, 'actioned')}
                      className="px-3 py-1 text-sm bg-green-100 text-green-800 rounded hover:bg-green-200"
                    >
                      Mark Actioned
                    </button>
                    <button
                      onClick={() => updateStatus(signal.id, 'dismissed')}
                      className="px-3 py-1 text-sm bg-gray-100 text-gray-800 rounded hover:bg-gray-200"
                    >
                      Dismiss
                    </button>
                    <Link
                      href={`/risk-log?item=${signal.id}`}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import { format } from 'date-fns';
import Link from 'next/link';

interface Signal {
  id: string;
  title: string;
  published_at: string;
  canonical_url: string;
  enrichments?: {
    category: string;
    summary: string;
    why_it_matters: string;
  };
  scores?: {
    relevance_score: number;
    impact_score: number;
    urgency_score: number;
    matched_property_ids: string[];
  };
  statuses?: {
    status: string;
  };
}

export default function RiskLog() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: '',
    minImpact: '',
    propertyId: '',
    startDate: '',
    endDate: '',
  });
  
  useEffect(() => {
    fetchSignals();
  }, [filters]);
  
  const fetchSignals = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.minImpact) params.append('minImpact', filters.minImpact);
    if (filters.propertyId) params.append('propertyId', filters.propertyId);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    
    const response = await fetch(`/api/risk-log?${params.toString()}`);
    const data = await response.json();
    setSignals(data);
    setLoading(false);
  };
  
  const categories = [
    'rates_finance',
    'regulation_tax',
    'planning_development',
    'infrastructure_transport',
    'local_economy_jobs',
    'environment_risk',
    'crime_safety',
    'market_rents_prices',
    'other',
  ];
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Risk Log</h2>
          
          {/* Filters */}
          <div className="bg-white p-4 rounded-lg shadow mb-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="">All</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Min Impact
                </label>
                <select
                  value={filters.minImpact}
                  onChange={(e) => setFilters({ ...filters, minImpact: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="">All</option>
                  <option value="4">4+</option>
                  <option value="3">3+</option>
                  <option value="2">2+</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              
              <div className="flex items-end">
                <button
                  onClick={() => setFilters({
                    category: '',
                    minImpact: '',
                    propertyId: '',
                    startDate: '',
                    endDate: '',
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>
          
          {loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : signals.length === 0 ? (
            <div className="text-center py-12 text-gray-500">No signals found</div>
          ) : (
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Title
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Scores
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Published
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {signals.map((signal) => (
                    <tr key={signal.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <a
                          href={signal.canonical_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-blue-600 hover:text-blue-800"
                        >
                          {signal.title}
                        </a>
                        {signal.enrichments?.summary && (
                          <p className="text-xs text-gray-500 mt-1">
                            {signal.enrichments.summary.substring(0, 100)}...
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {signal.enrichments?.category?.replace(/_/g, ' ') || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {signal.scores ? (
                          <div>
                            <span className="inline-block mr-2">
                              I:{signal.scores.impact_score}/5
                            </span>
                            <span className="inline-block mr-2">
                              R:{signal.scores.relevance_score}/5
                            </span>
                            <span className="inline-block">
                              U:{signal.scores.urgency_score}/5
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {format(new Date(signal.published_at), 'PP')}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {signal.statuses ? (
                          <span className={`px-2 py-1 rounded text-xs ${
                            signal.statuses.status === 'new' ? 'bg-blue-100 text-blue-800' :
                            signal.statuses.status === 'actioned' ? 'bg-green-100 text-green-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {signal.statuses.status}
                          </span>
                        ) : (
                          <span className="text-gray-400">new</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

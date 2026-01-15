'use client';

import { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function Trends() {
  const [trends, setTrends] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'7' | '30'>('7');
  
  useEffect(() => {
    fetchTrends();
  }, [period]);
  
  const fetchTrends = async () => {
    setLoading(true);
    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - parseInt(period));
    
    const response = await fetch(`/api/risk-log?startDate=${daysAgo.toISOString().split('T')[0]}`);
    const data = await response.json();
    
    // Calculate trends
    const byCategory: Record<string, number> = {};
    const byLocation: Record<string, number> = {};
    const byImpact: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    
    for (const item of data) {
      if (item.enrichments?.category) {
        byCategory[item.enrichments.category] = (byCategory[item.enrichments.category] || 0) + 1;
      }
      
      if (item.enrichments?.locations_json) {
        for (const loc of item.enrichments.locations_json) {
          byLocation[loc] = (byLocation[loc] || 0) + 1;
        }
      }
      
      if (item.scores?.impact_score) {
        byImpact[item.scores.impact_score.toString()] = (byImpact[item.scores.impact_score.toString()] || 0) + 1;
      }
    }
    
    setTrends({
      byCategory: Object.entries(byCategory).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value })),
      byLocation: Object.entries(byLocation).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, value]) => ({ name, value })),
      byImpact: Object.entries(byImpact).map(([name, value]) => ({ name: `Impact ${name}`, value })),
      total: data.length,
    });
    
    setLoading(false);
  };
  
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7300'];
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Trends</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setPeriod('7')}
                className={`px-4 py-2 rounded text-sm font-medium ${
                  period === '7' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
                }`}
              >
                Last 7 Days
              </button>
              <button
                onClick={() => setPeriod('30')}
                className={`px-4 py-2 rounded text-sm font-medium ${
                  period === '30' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
                }`}
              >
                Last 30 Days
              </button>
            </div>
          </div>
          
          {loading ? (
            <div className="text-center py-12">Loading trends...</div>
          ) : !trends ? (
            <div className="text-center py-12 text-gray-500">No data available</div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold mb-4">Total Signals: {trends.total}</h3>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold mb-4">By Category</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={trends.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-semibold mb-4">Top Locations</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={trends.byLocation} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={100} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#10b981" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-semibold mb-4">By Impact Score</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={trends.byImpact}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {trends.byImpact.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

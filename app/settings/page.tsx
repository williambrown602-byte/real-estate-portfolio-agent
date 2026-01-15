'use client';

import { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import { Source } from '@/lib/types/database';

export default function Settings() {
  const [sources, setSources] = useState<Source[]>([]);
  const [settings, setSettings] = useState({
    email_address: '',
    alert_threshold_impact: 4,
    alert_threshold_relevance: 3,
    alert_threshold_urgency: 4,
    email_notifications_enabled: true,
  });
  const [newSource, setNewSource] = useState({
    name: '',
    type: 'RSS' as Source['type'],
    url: '',
  });
  
  useEffect(() => {
    fetchSources();
    fetchSettings();
  }, []);
  
  const fetchSources = async () => {
    const response = await fetch('/api/sources');
    const data = await response.json();
    setSources(data);
  };
  
  const fetchSettings = async () => {
    // TODO: Implement user settings fetch
  };
  
  const addSource = async () => {
    await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSource),
    });
    setNewSource({ name: '', type: 'RSS', url: '' });
    fetchSources();
  };
  
  const toggleSource = async (id: string, enabled: boolean) => {
    await fetch(`/api/sources/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    fetchSources();
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Settings</h2>
          
          {/* Email Settings */}
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Email Notifications</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={settings.email_address}
                  onChange={(e) => setSettings({ ...settings, email_address: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  placeholder="your@email.com"
                />
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.email_notifications_enabled}
                  onChange={(e) => setSettings({ ...settings, email_notifications_enabled: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Enable email notifications
                </label>
              </div>
            </div>
          </div>
          
          {/* Alert Thresholds */}
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Alert Thresholds</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Impact Score
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={settings.alert_threshold_impact}
                  onChange={(e) => setSettings({ ...settings, alert_threshold_impact: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Relevance Score
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={settings.alert_threshold_relevance}
                  onChange={(e) => setSettings({ ...settings, alert_threshold_relevance: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Urgency Score
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={settings.alert_threshold_urgency}
                  onChange={(e) => setSettings({ ...settings, alert_threshold_urgency: parseInt(e.target.value) })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>
          </div>
          
          {/* RSS Sources */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">RSS Sources</h3>
            
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Add New Source</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Source Name"
                  value={newSource.name}
                  onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
                <select
                  value={newSource.type}
                  onChange={(e) => setNewSource({ ...newSource, type: e.target.value as Source['type'] })}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="RSS">RSS</option>
                  <option value="API">API</option>
                  <option value="Email">Email</option>
                </select>
                <input
                  type="url"
                  placeholder="URL"
                  value={newSource.url}
                  onChange={(e) => setNewSource({ ...newSource, url: e.target.value })}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
                <button
                  onClick={addSource}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  Add Source
                </button>
              </div>
            </div>
            
            <div className="space-y-2">
              {sources.map((source) => (
                <div key={source.id} className="flex items-center justify-between p-3 border border-gray-200 rounded">
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{source.name}</div>
                    <div className="text-sm text-gray-500">{source.url}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      source.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {source.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                    <button
                      onClick={() => toggleSource(source.id, !source.enabled)}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      {source.enabled ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

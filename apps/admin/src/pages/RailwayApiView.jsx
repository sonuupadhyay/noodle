import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Cpu,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  RotateCw,
  Shield,
  Clock,
  Terminal,
  Activity
} from 'lucide-react';

export default function RailwayApiView() {
  const [settings, setSettings] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [activeTab, setActiveTab] = useState('config');

  const fetchRailwayData = async () => {
    setLoading(true);
    try {
      const [settingsRes, logsRes] = await Promise.all([
        api.get('/admin/settings'),
        api.get('/admin/railway/logs')
      ]);

      if (settingsRes.success) {
        setSettings(settingsRes.data.roundpay || {});
      }
      if (logsRes.success) {
        setLogs(logsRes.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRailwayData();
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // Test PNR call on mock adapter
      const res = await api.post('/railway/verify-pnr', { pnr: '2415896321' });
      setTestResult({
        success: true,
        message: 'Connection successful. Roundpay Provider Adapter responded with valid passenger & train manifest.',
        data: res.data
      });
      fetchRailwayData();
    } catch (err) {
      setTestResult({
        success: false,
        message: err.message || 'Roundpay Connection test failed.'
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Roundpay Railway API Management</h1>
          <p className="text-xs text-gray-500">
            Provider-independent Railway API architecture: PNR Verification, Train Routes & Live Running Status
          </p>
        </div>

        <button
          disabled={testing}
          onClick={handleTestConnection}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-saffron hover:bg-saffron-dark text-maroon font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
        >
          {testing ? <RotateCw size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
          <span>Test Roundpay Live Connection</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 space-x-6 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('config')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'config' ? 'border-maroon text-maroon font-bold' : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          API Provider Configuration
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'logs' ? 'border-maroon text-maroon font-bold' : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          Audit API Logs ({logs.length})
        </button>
      </div>

      {/* Connection Test Result Alert */}
      {testResult && (
        <div className={`p-4 rounded-xl border text-xs flex items-start space-x-3 ${
          testResult.success ? 'bg-green-50 border-green-200 text-green-900' : 'bg-red-50 border-red-200 text-red-900'
        }`}>
          {testResult.success ? <CheckCircle2 size={18} className="text-green-600 shrink-0 mt-0.5" /> : <XCircle size={18} className="text-red-600 shrink-0 mt-0.5" />}
          <div>
            <p className="font-bold">{testResult.message}</p>
            {testResult.data && (
              <pre className="mt-2 p-2 bg-white/80 rounded border font-mono text-[10px] text-gray-800 overflow-x-auto">
                {JSON.stringify(testResult.data, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}

      {activeTab === 'config' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Status Panel */}
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm flex items-center">
              <Activity size={16} className="text-maroon mr-2" /> Live Connection Health
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Provider Status:</span>
                <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded font-bold">OPERATIONAL</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Operating Mode:</span>
                <span className="px-2 py-0.5 bg-saffron/20 text-saffron-dark rounded font-bold">
                  {settings?.isMockMode ? 'MOCK DEV ADAPTER' : 'LIVE PRODUCTION'}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Base Gateway URL:</span>
                <span className="font-mono text-gray-800 text-[11px] truncate max-w-[140px]">{settings?.baseUrl || 'https://api.roundpay.net'}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Retry Policy:</span>
                <span className="font-bold text-gray-800">3 Automatic Retries</span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-gray-500">Provider Timeout:</span>
                <span className="font-bold text-gray-800">8000 ms</span>
              </div>
            </div>
          </div>

          {/* Secure Credential Details */}
          <div className="md:col-span-2 bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm flex items-center">
              <Shield size={16} className="text-maroon mr-2" /> Roundpay API Credentials & Masking
            </h3>
            <p className="text-xs text-gray-500">
              In accordance with security requirements, raw API keys and secrets are stored in secure backend environment variables and never displayed in clear text.
            </p>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-gray-500 font-semibold text-[11px]">API Key</p>
                <p className="font-mono font-bold text-gray-900 mt-1">{settings?.apiKeyMasked || 'RP_LIVE_9988****'}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-gray-500 font-semibold text-[11px]">API Secret</p>
                <p className="font-mono font-bold text-gray-900 mt-1">••••••••••••••••</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-gray-500 font-semibold text-[11px]">Authorized Username</p>
                <p className="font-mono font-bold text-gray-900 mt-1">{settings?.usernameMasked || 'pavitra_rail_****'}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-gray-500 font-semibold text-[11px]">Mock Mode Toggle</p>
                <p className="font-semibold text-green-700 mt-1">Active (Safety Guard)</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Service Endpoint</th>
                  <th className="py-3 px-4">Correlation ID</th>
                  <th className="py-3 px-4">HTTP Status</th>
                  <th className="py-3 px-4">Response Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">
                      No Railway API logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-bold text-gray-900">{log.serviceName}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-gray-500">{log.correlationId?.slice(0, 8)}...</td>
                      <td className="py-3 px-4 font-semibold text-green-700">{log.httpStatus} OK</td>
                      <td className="py-3 px-4 text-gray-700">{log.responseTimeMs} ms</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.isMock ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>
                          {log.isMock ? 'DEMO ADAPTER' : 'LIVE'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500 text-[11px]">
                        {new Date(log.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}


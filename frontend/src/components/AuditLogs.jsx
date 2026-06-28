import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { ArrowLeft, ClipboardList, ShieldAlert } from 'lucide-react';

export default function AuditLogs({ onBack }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/audit-logs/');
      setLogs(response.data);
    } catch (error) {
      console.error("Error fetching audit logs", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="min-h-screen theme-bg theme-text p-6">
      <div className="max-w-6xl mx-auto flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 theme-text-secondary hover:theme-text hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 transition text-sm cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>

        <h2 className="text-xl font-bold font-mono flex items-center gap-2">
          <ShieldAlert size={20} className="text-blue-500" />
          <span>Security Audit Trail</span>
        </h2>
      </div>

      <div className="max-w-6xl mx-auto glass-panel rounded-2xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center theme-text-secondary">
            <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
            <span>Retrieving security records...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-20 text-center theme-text-muted">
            <ClipboardList size={48} className="mx-auto theme-text-secondary mb-4 stroke-[1.2]" />
            <p className="font-semibold text-lg">No security log entries found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5 text-xs theme-text-secondary font-semibold uppercase tracking-wider bg-white/2 bg-opacity-[0.02]">
                  <th className="px-6 py-4">Timestamp</th>
                  <th className="px-6 py-4">User / Badge</th>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Incident Link</th>
                  <th className="px-6 py-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/2 transition-colors">
                    <td className="px-6 py-4 text-xs font-mono theme-text-secondary">
                      {new Date(log.timestamp).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'medium'
                      })}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-white">
                      {log.user.username} <span className="text-xs text-blue-400 font-normal">({log.user.role})</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        log.action.includes('APPROVE') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        log.action.includes('EDIT') ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        log.action.includes('CREATE') ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                        log.action.includes('LOGIN') ? 'bg-gray-500/10 theme-text-secondary border border-gray-500/20' :
                        'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono theme-text-secondary">
                      {log.case_id ? `#CR-00${log.case_id}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-xs theme-text-secondary max-w-[300px] truncate" title={log.details}>
                      {log.details || 'No meta details logged'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { Search, FolderOpen, Clock, CheckCircle2, FileText, Plus, LogOut, Map, Settings, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../App';

export default function Dashboard({ user, onLogout, onSelectCase, onCreateCaseClick, onNavigateToLogs, onNavigateToHeatmap }) {
  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/cases/', {
        params: {
          search: search || undefined,
          status: statusFilter || undefined
        }
      });
      setCases(response.data);
    } catch (error) {
      console.error("Error fetching cases", error);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  const totalCases = cases.length;
  const pendingCases = cases.filter(c => c.status === 'Under_Review').length;
  const approvedCases = cases.filter(c => c.status === 'Approved').length;
  const draftCases = cases.filter(c => c.status === 'Draft').length;

  return (
    <div className="min-h-screen theme-bg theme-text">
      {/* Header bar */}
      <header className="theme-header sticky top-0 z-30 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500/10 rounded-xl border border-blue-500/20 flex items-center justify-center text-blue-500">
            <span className="font-mono font-bold text-lg">C</span>
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-wide leading-none font-mono theme-text">CrimeGPT</h1>
            <span className="text-xs theme-text-muted">Police Department Portal</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-semibold theme-text">{user.username}</div>
            <div className="text-xs text-blue-500 dark:text-blue-400 font-medium">{user.role}</div>
          </div>
          
          {user.role === 'Admin' && (
            <button
              onClick={onNavigateToLogs}
              className="px-3 py-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 transition cursor-pointer"
            >
              System Admin Panel
            </button>
          )}

          {/* Settings button */}
          <button
            onClick={() => setShowSettings(true)}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 theme-text-secondary hover:bg-slate-200 dark:hover:bg-white/10 transition active:scale-95 cursor-pointer"
            title="Settings"
          >
            <Settings size={16} />
          </button>

          <button
            onClick={onLogout}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 transition active:scale-95 cursor-pointer"
            title="Log Out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Workspace banner */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold font-mono theme-text">Officer Intelligence Board</h2>
            <p className="theme-text-secondary text-sm mt-1">Review AI-assisted documentation, file reports, and analyze evidence.</p>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={onNavigateToHeatmap}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border theme-border bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 font-medium text-sm transition-all cursor-pointer theme-text"
            >
              <Map size={16} className="text-blue-500" />
              <span>Crime Heatmap</span>
            </button>
            
            {user.role !== 'Investigator' && (
              <button
                onClick={onCreateCaseClick}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 font-medium text-sm transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer text-white"
              >
                <Plus size={16} />
                <span>Log New Incident</span>
              </button>
            )}
          </div>
        </div>

        {/* Stat metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {[
            { icon: <FolderOpen size={22} />, value: totalCases, label: 'Total Incidents', color: 'blue' },
            { icon: <Clock size={22} />, value: pendingCases, label: 'Pending Review', color: 'amber', pulse: true },
            { icon: <CheckCircle2 size={22} />, value: approvedCases, label: 'Approved FIRs', color: 'emerald' },
            { icon: <FileText size={22} />, value: draftCases, label: 'Draft Reports', color: 'gray' },
          ].map(({ icon, value, label, color, pulse }) => (
            <div key={label} className="glass-panel p-5 rounded-xl flex items-center gap-4">
              <div className={`w-12 h-12 bg-${color}-500/10 rounded-xl flex items-center justify-center text-${color}-500 ${pulse ? 'animate-pulse-soft' : ''}`}>
                {icon}
              </div>
              <div>
                <div className="text-2xl font-bold font-mono theme-text">{value}</div>
                <div className="text-xs theme-text-muted uppercase tracking-wider font-semibold">{label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Search bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 theme-text-muted" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg glass-input text-sm"
              placeholder="Search by ID, Victim, Suspect, Phone, Aadhaar, Plate, BNS/IPC, Type..."
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-lg glass-input text-sm appearance-none cursor-pointer min-w-[150px]"
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Under_Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Needs_Changes">Needs Changes</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        {/* Incident table */}
        <div className="glass-panel rounded-xl overflow-hidden shadow-xl">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center theme-text-secondary">
              <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
              <span>Loading incident records...</span>
            </div>
          ) : cases.length === 0 ? (
            <div className="py-20 text-center theme-text-muted">
              <FolderOpen size={48} className="mx-auto mb-4 stroke-[1.2] opacity-40" />
              <p className="font-semibold text-lg theme-text-secondary">No incident records found</p>
              <p className="text-sm theme-text-muted mt-1">Try modifying your search query or log a new case.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b theme-border text-xs theme-text-muted font-semibold uppercase tracking-wider" style={{ backgroundColor: 'var(--table-header-bg)' }}>
                    <th className="px-6 py-4">Incident Title</th>
                    <th className="px-6 py-4">Classification</th>
                    <th className="px-6 py-4">Logged By</th>
                    <th className="px-6 py-4">Date Filed</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => onSelectCase(c.id)}
                      className="border-b theme-border cursor-pointer transition-colors"
                      style={{ '--hover-bg': 'var(--table-row-hover)' }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--table-row-hover)'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = ''}
                    >
                      <td className="px-6 py-4 font-semibold theme-text max-w-[300px] truncate">{c.title}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs">
                          {c.classification || "General"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm theme-text-secondary">{c.creator.username}</td>
                      <td className="px-6 py-4 text-sm theme-text-secondary">
                        {new Date(c.created_at).toLocaleDateString(undefined, {
                          month: 'short', day: 'numeric', year: 'numeric'
                        })}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          c.status === 'Approved' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' :
                          c.status === 'Under_Review' ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400' :
                          c.status === 'Needs_Changes' ? 'bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400' :
                          'bg-gray-500/10 border-gray-500/20 text-gray-500 dark:text-gray-400'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            c.status === 'Approved' ? 'bg-emerald-500' :
                            c.status === 'Under_Review' ? 'bg-amber-500 animate-pulse' :
                            c.status === 'Needs_Changes' ? 'bg-red-500' :
                            'bg-gray-400'
                          }`} />
                          {c.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* ===== SETTINGS MODAL ===== */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className="absolute inset-0 bg-black/30 dark:bg-black/50 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-sm glass-panel rounded-2xl p-6 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Settings size={18} className="text-blue-500" />
                <h2 className="font-bold text-base theme-text font-mono">Settings</h2>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="w-7 h-7 flex items-center justify-center rounded-lg theme-text-muted hover:theme-text transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Appearance section */}
            <div>
              <p className="text-xs font-semibold theme-text-muted uppercase tracking-wider mb-4">Appearance</p>
              
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-white/5 border theme-border">
                <div className="flex items-center gap-3">
                  {isDark ? (
                    <Moon size={18} className="text-blue-400" />
                  ) : (
                    <Sun size={18} className="text-amber-500" />
                  )}
                  <div>
                    <div className="text-sm font-semibold theme-text">Dark Mode</div>
                    <div className="text-xs theme-text-muted">{isDark ? 'Dark theme active' : 'Light theme active'}</div>
                  </div>
                </div>

                <label className="toggle-switch cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDark}
                    onChange={toggleTheme}
                  />
                  <span className="toggle-slider" />
                </label>
              </div>
            </div>

            {/* User info section */}
            <div className="mt-5">
              <p className="text-xs font-semibold theme-text-muted uppercase tracking-wider mb-4">Session</p>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/5 border theme-border space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="theme-text-secondary">Logged in as</span>
                  <span className="font-semibold theme-text">{user.username}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="theme-text-secondary">Role</span>
                  <span className="font-semibold text-blue-500 dark:text-blue-400">{user.role}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="mt-6 w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { ShieldCheck, UserCheck, BarChart3, ClipboardList, ShieldAlert, Users } from 'lucide-react';

export default function AdminAnalytics({ onBack }) {
  const [cases, setCases] = useState([]);
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('analytics'); // analytics, logs, users
  
  // User creation state
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('Officer');
  const [userMsg, setUserMsg] = useState('');

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const casesResponse = await api.get('/api/cases/');
      setCases(casesResponse.data);

      const logsResponse = await api.get('/api/audit-logs/');
      setLogs(logsResponse.data);
      
      // Compute list of unique users from case logs and audit logs
      const uniqueUsers = [];
      logsResponse.data.forEach(log => {
        const u = log.user;
        if (u && !uniqueUsers.some(item => item.id === u.id)) {
          uniqueUsers.push(u);
        }
      });
      setUsers(uniqueUsers);
    } catch (error) {
      console.error("Error fetching admin metrics data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserMsg('');
    try {
      await api.post('/api/auth/register', {
        username: newUsername,
        password: newPassword,
        role: newRole
      });
      setUserMsg(`User "${newUsername}" created successfully as ${newRole}.`);
      setNewUsername('');
      setNewPassword('');
      fetchAdminData();
    } catch (error) {
      setUserMsg(error.response?.data?.detail || "Failed to create user.");
    }
  };

  // --- COMPUTE STATISTICS ---
  const total = cases.length;
  const approved = cases.filter(c => c.status === 'Approved').length;
  const review = cases.filter(c => c.status === 'Under_Review').length;
  const revisions = cases.filter(c => c.status === 'Needs_Changes').length;
  const drafts = cases.filter(c => c.status === 'Draft').length;

  // 1. Crime Category frequencies
  const categoriesMap = {};
  cases.forEach(c => {
    const cat = c.classification || "General";
    categoriesMap[cat] = (categoriesMap[cat] || 0) + 1;
  });
  const categoriesList = Object.entries(categoriesMap).map(([name, val]) => ({ name, val }));

  // 2. Case frequency by Day (Last 7 Days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split('T')[0];
  }).reverse();

  const dailyCasesMap = {};
  last7Days.forEach(day => { dailyCasesMap[day] = 0; });
  cases.forEach(c => {
    const day = c.created_at.split('T')[0];
    if (day in dailyCasesMap) {
      dailyCasesMap[day] += 1;
    }
  });
  const dailyCasesList = last7Days.map(day => ({
    label: new Date(day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }),
    val: dailyCasesMap[day]
  }));

  // SVG Chart Dimensions
  const chartW = 380;
  const chartH = 200;

  return (
    <div className="min-h-screen theme-bg theme-text">
      {/* Top Banner Navigation */}
      <header className="border-b border-slate-200 dark:border-white/10 theme-bg/80 backdrop-blur-md sticky top-0 z-30 px-6 py-4 flex justify-between items-center print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500/10 rounded-xl border border-blue-500/20 flex items-center justify-center text-blue-500">
            <span className="font-mono font-bold text-lg">A</span>
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-wide leading-none font-mono">CrimeGPT Admin</h1>
            <span className="text-xs theme-text-secondary">System Oversight & Security Controls</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="px-3 py-1.5 rounded-lg border border-white/15 text-xs theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 transition cursor-pointer"
          >
            Dashboard
          </button>
          
          <button
            onClick={() => setTab('analytics')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'analytics' ? 'bg-blue-600 text-white' : 'theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5'}`}
          >
            Analytics
          </button>
          <button
            onClick={() => setTab('logs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'logs' ? 'bg-blue-600 text-white' : 'theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5'}`}
          >
            Audit Logs
          </button>
          <button
            onClick={() => setTab('users')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'users' ? 'bg-blue-600 text-white' : 'theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5'}`}
          >
            User Manager
          </button>
        </div>
      </header>

      {loading ? (
        <div className="py-32 flex flex-col items-center justify-center theme-text-secondary">
          <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
          <span className="font-mono text-sm">Processing system metrics...</span>
        </div>
      ) : (
        <main className="max-w-7xl mx-auto px-6 py-8">
          {tab === 'analytics' && (
            /* ANALYTICS SECTION */
            <div className="space-y-8 animate-pulse-soft">
              {/* Stat Metric Cards */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="glass-panel p-5 rounded-xl border border-slate-200 dark:border-white/5">
                  <div className="text-2xl font-bold font-mono">{total}</div>
                  <div className="text-[10px] theme-text-secondary font-bold uppercase tracking-wider mt-1">Total Incidents</div>
                </div>
                <div className="glass-panel p-5 rounded-xl border border-slate-200 dark:border-white/5">
                  <div className="text-2xl font-bold font-mono text-emerald-400">{approved}</div>
                  <div className="text-[10px] theme-text-secondary font-bold uppercase tracking-wider mt-1">Approved Cases</div>
                </div>
                <div className="glass-panel p-5 rounded-xl border border-slate-200 dark:border-white/5">
                  <div className="text-2xl font-bold font-mono text-amber-400">{review}</div>
                  <div className="text-[10px] theme-text-secondary font-bold uppercase tracking-wider mt-1">Under Review</div>
                </div>
                <div className="glass-panel p-5 rounded-xl border border-slate-200 dark:border-white/5">
                  <div className="text-2xl font-bold font-mono text-red-400">{revisions}</div>
                  <div className="text-[10px] theme-text-secondary font-bold uppercase tracking-wider mt-1">Needs Changes</div>
                </div>
                <div className="glass-panel p-5 rounded-xl border border-slate-200 dark:border-white/5">
                  <div className="text-2xl font-bold font-mono theme-text-secondary">{drafts}</div>
                  <div className="text-[10px] theme-text-secondary font-bold uppercase tracking-wider mt-1">Drafts</div>
                </div>
              </div>

              {/* SVG CHARTS GRID */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. Bar Chart: Crime Categories */}
                <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col h-[280px]">
                  <h3 className="text-xs font-bold font-mono theme-text-secondary mb-4 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart3 size={14} className="text-blue-500" />
                    <span>Crime Categories</span>
                  </h3>
                  <div className="flex-1 flex items-end justify-center pb-2">
                    {categoriesList.length === 0 ? (
                      <span className="text-xs theme-text-muted">No category metrics logged</span>
                    ) : (
                      <svg width={chartW} height={chartH} className="overflow-visible">
                        {/* Horizontal guidelines */}
                        <line x1={30} y1={20} x2={chartW} y2={20} stroke="rgba(255,255,255,0.05)" />
                        <line x1={30} y1={90} x2={chartW} y2={90} stroke="rgba(255,255,255,0.05)" />
                        <line x1={30} y1={160} x2={chartW} y2={160} stroke="rgba(255,255,255,0.05)" />
                        <line x1={30} y1={160} x2={chartW} y2={160} stroke="rgba(255,255,255,0.2)" />
                        {categoriesList.map((cat, idx) => {
                          const maxVal = Math.max(...categoriesList.map(c => c.val), 1);
                          const barH = (cat.val / maxVal) * 140;
                          const barW = 35;
                          const spacing = (chartW - 30) / categoriesList.length;
                          const x = 30 + idx * spacing + (spacing - barW) / 2;
                          const y = 160 - barH;
                          
                          return (
                            <g key={idx}>
                              <rect
                                x={x}
                                y={y}
                                width={barW}
                                height={barH}
                                fill="url(#barGradient)"
                                rx={4}
                                className="transition-all hover:opacity-80"
                              />
                              <text x={x + barW/2} y={y - 8} fill="white" fontSize={10} textAnchor="middle" fontWeight="bold">
                                {cat.val}
                              </text>
                              <text x={x + barW/2} y={176} fill="#94a3b8" fontSize={9} textAnchor="middle" className="font-mono">
                                {cat.name.substring(0, 8)}
                              </text>
                            </g>
                          );
                        })}
                        {/* Gradient definition */}
                        <defs>
                          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" />
                            <stop offset="100%" stopColor="#1d4ed8" />
                          </linearGradient>
                        </defs>
                      </svg>
                    )}
                  </div>
                </div>

                {/* 2. Line Chart: Daily Crime Frequency */}
                <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col h-[280px]">
                  <h3 className="text-xs font-bold font-mono theme-text-secondary mb-4 uppercase tracking-wider flex items-center gap-1.5">
                    <ClipboardList size={14} className="text-blue-500" />
                    <span>Weekly Incident Frequency</span>
                  </h3>
                  <div className="flex-1 flex items-end justify-center pb-2">
                    <svg width={chartW} height={chartH} className="overflow-visible">
                      <line x1={30} y1={20} x2={chartW} y2={20} stroke="rgba(255,255,255,0.05)" />
                      <line x1={30} y1={90} x2={chartW} y2={90} stroke="rgba(255,255,255,0.05)" />
                      <line x1={30} y1={160} x2={chartW} y2={160} stroke="rgba(255,255,255,0.2)" />
                      {(() => {
                        const maxVal = Math.max(...dailyCasesList.map(d => d.val), 1);
                        const spacing = (chartW - 40) / (dailyCasesList.length - 1);
                        
                        const points = dailyCasesList.map((d, idx) => {
                          const x = 30 + idx * spacing;
                          const y = 160 - (d.val / maxVal) * 130;
                          return { x, y, label: d.label, val: d.val };
                        });

                        const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                        const areaD = `${pathD} L ${points[points.length-1].x} 160 L ${points[0].x} 160 Z`;
                        
                        return (
                          <g>
                            {/* Area Gradient */}
                            <path d={areaD} fill="url(#areaGradient)" />
                            {/* Line path */}
                            <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth={2.5} />
                            
                            {points.map((p, idx) => (
                              <g key={idx}>
                                <circle cx={p.x} cy={p.y} r={4.5} fill="#1d4ed8" stroke="white" strokeWidth={1.5} />
                                <text x={p.x} y={p.y - 10} fill="white" fontSize={9} textAnchor="middle" fontWeight="bold">
                                  {p.val}
                                </text>
                                <text x={p.x} y={176} fill="#94a3b8" fontSize={9} textAnchor="middle" className="font-mono">
                                  {p.label}
                                </text>
                              </g>
                            ))}
                            <defs>
                              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                          </g>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

                {/* 3. Pie Chart: Case Status Breakdown */}
                <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col h-[280px]">
                  <h3 className="text-xs font-bold font-mono theme-text-secondary mb-4 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-blue-500" />
                    <span>Resolution Breakdown</span>
                  </h3>
                  <div className="flex-grow flex items-center justify-center relative">
                    {total === 0 ? (
                      <span className="text-xs theme-text-muted">No cases recorded</span>
                    ) : (
                      <div className="flex items-center gap-6">
                        {/* Circular dasharray pie chart */}
                        <svg width={140} height={140} className="transform -rotate-90">
                          {(() => {
                            const r = 50;
                            const circ = 2 * Math.PI * r;
                            
                            const shareApproved = (approved / total) * circ;
                            const shareReview = (review / total) * circ;
                            const shareRevisions = (revisions / total) * circ;
                            const shareDrafts = (drafts / total) * circ;

                            return (
                              <g>
                                <circle cx={70} cy={70} r={r} fill="none" stroke="#1e293b" strokeWidth={18} />
                                
                                {approved > 0 && (
                                  <circle
                                    cx={70}
                                    cy={70}
                                    r={r}
                                    fill="none"
                                    stroke="#10b981"
                                    strokeWidth={18}
                                    strokeDasharray={`${shareApproved} ${circ}`}
                                    strokeDashoffset={0}
                                  />
                                )}
                                {review > 0 && (
                                  <circle
                                    cx={70}
                                    cy={70}
                                    r={r}
                                    fill="none"
                                    stroke="#f59e0b"
                                    strokeWidth={18}
                                    strokeDasharray={`${shareReview} ${circ}`}
                                    strokeDashoffset={-shareApproved}
                                  />
                                )}
                                {revisions > 0 && (
                                  <circle
                                    cx={70}
                                    cy={70}
                                    r={r}
                                    fill="none"
                                    stroke="#ef4444"
                                    strokeWidth={18}
                                    strokeDasharray={`${shareRevisions} ${circ}`}
                                    strokeDashoffset={-(shareApproved + shareReview)}
                                  />
                                )}
                                {drafts > 0 && (
                                  <circle
                                    cx={70}
                                    cy={70}
                                    r={r}
                                    fill="none"
                                    stroke="#6b7280"
                                    strokeWidth={18}
                                    strokeDasharray={`${shareDrafts} ${circ}`}
                                    strokeDashoffset={-(shareApproved + shareReview + shareRevisions)}
                                  />
                                )}
                              </g>
                            );
                          })()}
                        </svg>
                        
                        <div className="space-y-2 text-xs">
                          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /><span>Approved ({approved})</span></div>
                          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /><span>Review ({review})</span></div>
                          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /><span>Changes ({revisions})</span></div>
                          <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-gray-500" /><span>Drafts ({drafts})</span></div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {tab === 'logs' && (
            /* SECURITY AUDIT LOG TRAIL */
            <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-2xl">
              <div className="p-5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-white/5 flex items-center gap-2">
                <ShieldAlert size={18} className="text-red-500 animate-pulse" />
                <h3 className="font-bold text-sm font-mono theme-text uppercase tracking-wider">Access Registry Logs</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/5 text-[10px] theme-text-secondary font-semibold uppercase tracking-wider bg-white/2">
                      <th className="px-6 py-4">Timestamp</th>
                      <th className="px-6 py-4">Officer/Badge</th>
                      <th className="px-6 py-4">IP Address</th>
                      <th className="px-6 py-4">Device</th>
                      <th className="px-6 py-4">Browser</th>
                      <th className="px-6 py-4">Action</th>
                      <th className="px-6 py-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/5 font-mono theme-text-secondary">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5">
                        <td className="px-6 py-4 theme-text-muted">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 font-semibold theme-text font-sans">
                          {log.user.username} <span className="text-[10px] text-blue-400 font-normal">({log.user.role})</span>
                        </td>
                        <td className="px-6 py-4">{log.ip_address || "127.0.0.1"}</td>
                        <td className="px-6 py-4">{log.device_info || "Desktop"}</td>
                        <td className="px-6 py-4">{log.browser_info || "Chrome"}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.action.includes('APPROVE') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            log.action.includes('EDIT') ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                            log.action.includes('CREATE') ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                            'bg-gray-500/15 theme-text-secondary border border-slate-200 dark:border-white/5'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-6 py-4 max-w-[200px] truncate" title={log.details}>
                          {log.details || 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'users' && (
            /* USER ACCOUNT MANAGEMENT PANEL */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Add User form */}
              <div className="lg:col-span-4">
                <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-white/10 shadow-2xl">
                  <h3 className="font-bold text-sm font-mono uppercase tracking-wider theme-text-secondary mb-6 flex items-center gap-2">
                    <UserCheck size={16} className="text-blue-500" />
                    <span>Create User Credentials</span>
                  </h3>
                  
                  {userMsg && (
                    <div className="mb-4 p-3 rounded bg-blue-500/10 border border-blue-500/25 text-xs text-blue-400">
                      {userMsg}
                    </div>
                  )}

                  <form onSubmit={handleCreateUser} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Username</label>
                      <input
                        type="text"
                        required
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                        placeholder="Enter badge ID / username"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Password</label>
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg glass-input text-xs"
                        placeholder="••••••••"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Security Authorization Role</label>
                      <select
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg glass-input text-xs theme-text theme-bg cursor-pointer"
                      >
                        <option value="Officer">Officer (Case Creator)</option>
                        <option value="Investigator">Investigator (Approving Authority)</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 bg-blue-600 hover:bg-blue-500 font-semibold text-xs rounded-lg shadow-lg shadow-blue-500/10 active:scale-95 transition cursor-pointer theme-text"
                    >
                      Provision User Account
                    </button>
                  </form>
                </div>
              </div>

              {/* Users List */}
              <div className="lg:col-span-8">
                <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-2xl">
                  <div className="p-5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-white/5 flex items-center gap-2">
                    <Users size={16} className="text-blue-500" />
                    <h3 className="font-bold text-sm font-mono theme-text uppercase tracking-wider">Registered Officers Registry</h3>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-white/5 text-[10px] theme-text-secondary font-semibold uppercase tracking-wider bg-white/2">
                          <th className="px-6 py-4">Badge User ID</th>
                          <th className="px-6 py-4">Assigned Role</th>
                          <th className="px-6 py-4">Account Created At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-white/5 font-mono theme-text-secondary">
                        {users.map((u, i) => (
                          <tr key={i} className="hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5">
                            <td className="px-6 py-4 font-bold theme-text font-sans">{u.username}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                u.role === 'Admin' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                u.role === 'Investigator' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              }`}>
                                {u.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 theme-text-muted">
                              {new Date(u.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}

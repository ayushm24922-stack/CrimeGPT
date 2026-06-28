import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Map, Filter, Navigation, Compass, ShieldAlert } from 'lucide-react';

export default function CrimeHeatmap({ onBack }) {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterStation, setFilterStation] = useState('');
  const [selectedCase, setSelectedCase] = useState(null);

  // Fetch approved cases
  useEffect(() => {
    const fetchCases = async () => {
      setLoading(true);
      try {
        const response = await api.get('/api/cases/', { params: { status: 'Approved' } });
        setCases(response.data);
      } catch (error) {
        console.error('Error fetching cases for heatmap:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchCases();
  }, []);

  // Filter cases
  const filteredCases = cases.filter((c) => {
    // Filter type
    if (filterType) {
      const cat = (c.classification || '').toLowerCase();
      const filt = filterType.toLowerCase();
      if (filt === 'theft/robbery') {
        if (!cat.includes('theft') && !cat.includes('robbery')) return false;
      } else if (!cat.includes(filt)) {
        return false;
      }
    }
    
    // Filter severity
    const risk = c.ai_analysis?.risk_level || 'Low';
    if (filterSeverity && risk !== filterSeverity) return false;
    
    // Filter station
    if (filterStation && !c.location.toLowerCase().includes(filterStation.toLowerCase())) return false;
    
    return true;
  });

  // Bengaluru coordinates reference box
  // Jayanagar: lat ~ 12.9279, lng ~ 77.5871
  // Indiranagar: lat ~ 12.9719, lng ~ 77.6412
  // Cubbon Park: lat ~ 12.9738, lng ~ 77.5954
  // Map boundary parameters (bounding box)
  const minLat = 12.90;
  const maxLat = 12.99;
  const minLng = 77.55;
  const maxLng = 77.66;

  // Convert GPS Coordinates to SVG X, Y
  const getCoordinates = (lat, lng) => {
    // Fallback if coordinates are out of bounds or missing
    const latitude = lat || 12.9352;
    const longitude = lng || 77.6244;
    
    const x = ((longitude - minLng) / (maxLng - minLng)) * 100;
    const y = 100 - ((latitude - minLat) / (maxLat - minLat)) * 100; // SVG 0 is top
    return { x: `${x}%`, y: `${y}%` };
  };

  const getRiskColor = (risk) => {
    if (risk === 'High') return 'bg-red-500 shadow-red-500/50';
    if (risk === 'Medium') return 'bg-amber-500 shadow-amber-500/50';
    return 'bg-blue-500 shadow-blue-500/50';
  };

  return (
    <div className="min-h-screen theme-bg theme-text p-6">
      {/* Top Header */}
      <div className="max-w-7xl mx-auto flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 theme-text-secondary hover:theme-text hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 transition text-sm cursor-pointer"
        >
          <Compass size={16} />
          <span>Back to Dashboard</span>
        </button>

        <h2 className="text-xl font-bold font-mono flex items-center gap-2">
          <Map size={22} className="text-blue-500" />
          <span>Crime Heatmap Directory</span>
        </h2>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Filters */}
        <div className="lg:col-span-3 space-y-5">
          <div className="glass-panel p-5 rounded-2xl shadow-xl border border-slate-200 dark:border-white/10">
            <h3 className="font-bold text-sm theme-text-secondary font-mono mb-4 flex items-center gap-2">
              <Filter size={14} className="text-blue-500" />
              <span>Map Filters</span>
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Crime Type</label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs theme-text theme-bg cursor-pointer"
                >
                  <option value="">All Categories</option>
                  <option value="Theft/Robbery">Theft / Robbery</option>
                  <option value="Physical Assault">Physical Assault</option>
                  <option value="Cybercrime">Cybercrime</option>
                  <option value="Traffic Accident">Traffic Accident</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Severity Level</label>
                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs theme-text theme-bg cursor-pointer"
                >
                  <option value="">All Severities</option>
                  <option value="High">High Severity</option>
                  <option value="Medium">Medium Severity</option>
                  <option value="Low">Low Severity</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Jurisdiction</label>
                <select
                  value={filterStation}
                  onChange={(e) => setFilterStation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs theme-text theme-bg cursor-pointer"
                >
                  <option value="">All Sectors</option>
                  <option value="Jayanagar">Jayanagar Police Station</option>
                  <option value="Indiranagar">Indiranagar Police Station</option>
                  <option value="Koramangala">Koramangala Police Station</option>
                  <option value="Cubbon Park">Cubbon Park Precinct</option>
                </select>
              </div>
            </div>
          </div>

          {/* Selected Node Details Box */}
          {selectedCase && (
            <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 shadow-xl relative animate-pulse-soft">
              <h4 className="font-bold text-xs text-blue-400 font-mono mb-2">Case Dossier Ref</h4>
              <h3 className="font-bold text-sm theme-text">{selectedCase.title}</h3>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="theme-text-secondary">Class:</span>
                  <span className="font-medium theme-text">{selectedCase.classification}</span>
                </div>
                <div className="flex justify-between">
                  <span className="theme-text-secondary">Location:</span>
                  <span className="font-medium theme-text text-right max-w-[150px] truncate">{selectedCase.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="theme-text-secondary">Severity:</span>
                  <span className={`font-semibold ${
                    (selectedCase.ai_analysis?.risk_level || 'Low') === 'High' ? 'text-red-400' :
                    (selectedCase.ai_analysis?.risk_level || 'Low') === 'Medium' ? 'text-amber-400' :
                    'text-blue-400'
                  }`}>
                    {selectedCase.ai_analysis?.risk_level || 'Low'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="theme-text-secondary">Date Logged:</span>
                  <span className="font-medium theme-text">{new Date(selectedCase.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="mt-4 p-2 bg-slate-100 dark:bg-white/5 rounded border border-slate-200 dark:border-white/5 text-[10px] theme-text-secondary font-mono max-h-[80px] overflow-y-auto">
                {selectedCase.description || "No description provided."}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Map Canvas */}
        <div className="lg:col-span-9">
          <div className="glass-panel rounded-2xl overflow-hidden relative border border-slate-200 dark:border-white/10 shadow-2xl h-[580px] bg-slate-950/20">
            {/* Grid Overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

            {/* Compass / Directions Overlay */}
            <div className="absolute top-4 right-4 flex flex-col items-center justify-center p-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-white/5 pointer-events-none">
              <Navigation size={18} className="text-blue-500 rotate-45" />
              <span className="text-[9px] theme-text-secondary font-bold uppercase mt-1">N (004°)</span>
            </div>

            {loading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center theme-text-secondary">
                <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
                <span>Generating interactive map matrix...</span>
              </div>
            ) : (
              <div className="w-full h-full relative">
                {/* SVG Mock Boundaries for Bengaluru Jurisdiction */}
                <svg className="w-full h-full opacity-[0.12] stroke-white stroke-2 fill-none pointer-events-none">
                  {/* Outer boundaries */}
                  <polygon points="10,10 90,20 85,85 15,90" />
                  <path d="M 15 45 Q 50 20 85 45" />
                  <path d="M 45 10 Q 60 50 45 90" />
                  {/* Sector rings */}
                  <circle cx="50%" cy="50%" r="20%" />
                  <circle cx="50%" cy="50%" r="35%" />
                </svg>

                {/* Grid Labels */}
                <span className="absolute bottom-3 left-4 text-[9px] theme-text-muted font-mono font-bold">GRID ACCURACY: 15m | BNS-MAP SCALE: 1:2500</span>
                <span className="absolute top-3 left-4 text-[9px] theme-text-muted font-mono font-bold">SECTOR JURISDICTION: BENGALURU EAST / CENTRAL</span>

                {/* Interactive Crime Radar Dots */}
                {filteredCases.map((c) => {
                  const pos = getCoordinates(c.latitude, c.longitude);
                  const risk = c.ai_analysis?.risk_level || 'Low';
                  const color = getRiskColor(risk);
                  const isSelected = selectedCase && selectedCase.id === c.id;
                  
                  return (
                    <div
                      key={c.id}
                      style={{ left: pos.x, top: pos.y }}
                      onClick={() => setSelectedCase(c)}
                      className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20 group"
                    >
                      {/* Radar Ring */}
                      <span className={`absolute -inset-2.5 rounded-full border opacity-50 ${
                        risk === 'High' ? 'border-red-500 animate-ping' :
                        risk === 'Medium' ? 'border-amber-500 animate-ping' :
                        'border-blue-500 animate-ping'
                      }`} style={{ animationDuration: '3s' }} />
                      
                      {/* Inner Dot */}
                      <div className={`w-3.5 h-3.5 rounded-full shadow-lg border border-slate-200 dark:border-white/20 transition-all ${color} ${
                        isSelected ? 'scale-150 ring-4 ring-white/10' : 'hover:scale-125'
                      }`} />

                      {/* Floating Indicator Tooltip */}
                      <div className="absolute left-1/2 -translate-x-1/2 bottom-5 px-2 py-1 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[9px] font-bold opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-30 font-mono shadow-xl text-white">
                        {c.title.substring(0, 20)}... ({risk})
                      </div>
                    </div>
                  );
                })}

                {filteredCases.length === 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center theme-text-muted">
                    <ShieldAlert size={36} className="theme-text-secondary mb-2 stroke-[1.2]" />
                    <span className="text-xs font-semibold">No cases match the selected filters</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

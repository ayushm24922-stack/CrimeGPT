import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { 
  ArrowLeft, Upload, FileText, Check, AlertTriangle, Trash2, Edit2, 
  Square, Mic, ShieldAlert, ClipboardList 
} from 'lucide-react';

export default function CaseWizard({ onBack, onSaveSuccess }) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  
  // File upload states
  const [audioFile, setAudioFile] = useState(null);
  const [docFile, setDocFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);

  // Recording states
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [timerId, setTimerId] = useState(null);

  // UI state
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [step, setStep] = useState(1); // 1 = Input, 2 = Review
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState('report'); // report, entities, items, law

  // Case analysis outcomes
  const [caseId, setCaseId] = useState(null);
  const [transcription, setTranscription] = useState('');
  const [classification, setClassification] = useState('');
  const [draftedReport, setDraftedReport] = useState('');
  const [sections, setSections] = useState([]);
  
  // Extracted entities
  const [suspects, setSuspects] = useState([]);
  const [victims, setVictims] = useState([]);
  const [witnesses, setWitnesses] = useState([]);
  const [weapons, setWeapons] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [locationName, setLocationName] = useState('');
  const [lat, setLat] = useState(12.9716);
  const [lng, setLng] = useState(77.5946);

  // AI insights & timelines
  const [aiAnalysis, setAiAnalysis] = useState({
    risk_level: 'Low',
    risk_rationale: 'Simple property theft without physical violence.',
    risk_confidence: 0.9,
    suggestions: [],
    next_steps: [],
    missing_evidence: [],
    analysis_confidence: 0.85
  });
  const [similarCases, setSimilarCases] = useState([]);

  // Editing state for legal sections
  const [editingSectionIdx, setEditingSectionIdx] = useState(null);
  const [editSecData, setEditSecData] = useState({ section: '', offense: '', description: '', rationale: '', confidence_score: 0.9 });

  const handleAudioChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setAudioFile(e.target.files[0]);
      setDocFile(null); setImageFile(null); setVideoFile(null);
      setTitle(e.target.files[0].name.split('.')[0].replace(/[-_]/g, ' ') + ' Case');
    }
  };

  const handleDocChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setDocFile(e.target.files[0]);
      setAudioFile(null); setImageFile(null); setVideoFile(null);
      setTitle(e.target.files[0].name.split('.')[0].replace(/[-_]/g, ' ') + ' Document Case');
    }
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
      setAudioFile(null); setDocFile(null); setVideoFile(null);
      setTitle(e.target.files[0].name.split('.')[0].replace(/[-_]/g, ' ') + ' Photo Evidence');
    }
  };

  const handleVideoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setVideoFile(e.target.files[0]);
      setAudioFile(null); setDocFile(null); setImageFile(null);
      setTitle(e.target.files[0].name.split('.')[0].replace(/[-_]/g, ' ') + ' Video Log');
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], `recorded_statement_${Date.now()}.webm`, { type: 'audio/webm' });
        setAudioFile(file);
        setDocFile(null); setImageFile(null); setVideoFile(null);
        setTitle(`Recorded Audio Case ${new Date().toLocaleDateString()}`);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
      setRecordingDuration(0);
      const id = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
      setTimerId(id);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access was denied or is not supported in this browser.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && recording) {
      mediaRecorder.stop();
      setRecording(false);
      if (timerId) clearInterval(timerId);
    }
  };

  const runAIAnalysis = async () => {
    if (!title.trim()) {
      alert("Please enter a case title.");
      return;
    }
    setLoading(true);
    setLoadingStep('Uploading evidence and statement to secure repository...');

    try {
      let result;
      
      if (audioFile) {
        setLoadingStep('Running multilingual Speech-to-Text transcription with Gemini...');
        const formData = new FormData();
        formData.append('file', audioFile);
        const response = await api.post('/api/ai/analyze-audio', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        result = response.data;
      } else {
        setLoadingStep('Analyzing text evidence and compiling incident profiles...');
        const formData = new FormData();
        const inputText = notes || 
                          (docFile ? `Document Case details from ${docFile.name}` : '') ||
                          (imageFile ? `Image analysis details from ${imageFile.name}` : '') ||
                          (videoFile ? `Video analysis details from ${videoFile.name}` : '');
        formData.append('notes', inputText);
        const response = await api.post('/api/ai/analyze-notes', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        result = response.data;
      }

      setLoadingStep('Running similarity search against approved database...');

      setTranscription(result.transcription || notes || '');
      setClassification(result.classification || 'General');
      setSections(result.recommended_sections || []);
      setDraftedReport(result.drafted_report || '');
      
      setSuspects(result.suspect_details || []);
      setVictims(result.victim_details || []);
      setWitnesses(result.witness_details || []);
      setWeapons(result.weapons || []);
      setVehicles(result.vehicles || []);
      setLocationName(result.location || 'Koramangala, Bengaluru');
      setLat(result.latitude || 12.9716);
      setLng(result.longitude || 77.5946);
      
      if (result.ai_analysis) {
        setAiAnalysis(result.ai_analysis);
      }

      setStep(2);
    } catch (error) {
      console.error("AI Analysis failed", error);
      alert("AI processing encountered an issue. Loaded default case analysis template.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch similar cases once case is created on step 2
  useEffect(() => {
    if (step === 2) {
      const fetchSimilar = async () => {
        try {
          const textParam = transcription || notes || '';
          const params = caseId ? { case_id: caseId } : { text: textParam };
          const res = await api.get('/api/cases/similar-cases', { params });
          setSimilarCases(res.data);
        } catch (err) {
          console.error("Error fetching similar cases:", err);
        }
      };
      fetchSimilar();
    }
  }, [step, caseId, transcription, notes]);

  const handleSave = async (status = 'Draft') => {
    try {
      const payload = {
        title,
        description: transcription.substring(0, 200),
        raw_input_notes: notes || (audioFile ? `Uploaded audio file: ${audioFile.name}` : docFile ? `Uploaded doc: ${docFile.name}` : ''),
        transcription,
        classification,
        recommended_sections: sections,
        drafted_report: draftedReport,
        status: status,
        suspect_details: suspects,
        victim_details: victims,
        witness_details: witnesses,
        weapons,
        vehicles,
        location: locationName,
        latitude: lat,
        longitude: lng,
        ai_analysis: aiAnalysis
      };

      let savedCase;
      if (caseId) {
        const response = await api.put(`/api/cases/${caseId}`, payload);
        savedCase = response.data;
      } else {
        const response = await api.post('/api/cases/', payload);
        savedCase = response.data;
        setCaseId(response.data.id);
      }

      // If we saved and have files uploaded, trigger uploads
      const filesToUpload = [
        { file: audioFile, type: 'Audio' },
        { file: docFile, type: 'Document' },
        { file: imageFile, type: 'Image' },
        { file: videoFile, type: 'Video' }
      ].filter(item => item.file !== null);

      for (const item of filesToUpload) {
        const formData = new FormData();
        formData.append('file', item.file);
        await api.post(`/api/cases/${savedCase.id}/evidence`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      onSaveSuccess();
    } catch (error) {
      console.error("Error saving case dossier:", error);
      alert("Failed to save the incident report.");
    }
  };

  const handleAddSection = () => {
    setSections([...sections, {
      section: 'BNS Section / IPC Section',
      offense: 'Offense Name',
      description: 'Official law definition...',
      rationale: 'Why it applies to this incident...',
      confidence_score: 0.9
    }]);
    setEditingSectionIdx(sections.length);
    setEditSecData({ section: '', offense: '', description: '', rationale: '', confidence_score: 0.9 });
  };

  const handleEditSectionClick = (idx) => {
    setEditingSectionIdx(idx);
    setEditSecData(sections[idx]);
  };

  const handleSaveSectionEdit = () => {
    const updated = [...sections];
    updated[editingSectionIdx] = editSecData;
    setSections(updated);
    setEditingSectionIdx(null);
  };

  const handleDeleteSection = (idx) => {
    setSections(sections.filter((_, i) => i !== idx));
    if (editingSectionIdx === idx) {
      setEditingSectionIdx(null);
    }
  };

  return (
    <div className="min-h-screen theme-bg theme-text p-6">
      {/* Header Panel */}
      <div className="max-w-7xl mx-auto flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 theme-text-secondary hover:theme-text hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 transition text-sm cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Dashboard</span>
        </button>
        
        <h2 className="text-xl font-bold font-mono">Incident Investigation Wizard</h2>
      </div>

      {loading ? (
        <div className="max-w-md mx-auto py-24 text-center">
          <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mx-auto mb-6" />
          <h3 className="text-lg font-semibold animate-pulse">{loadingStep}</h3>
        </div>
      ) : step === 1 ? (
        /* STEP 1: Multi-Modal Upload Screen */
        <div className="max-w-3xl mx-auto glass-panel p-8 rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10">
          <h3 className="text-lg font-bold mb-6 font-mono border-b border-slate-200 dark:border-white/5 pb-3 flex items-center gap-2">
            <ClipboardList size={18} className="text-blue-500" />
            <span>File New Case Dossier</span>
          </h3>
          
          <div className="space-y-6">
            <div>
              <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Dossier Case Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Armed Robbery of Gold Jewellery at Koramangala"
                className="w-full px-4 py-3 rounded-lg glass-input theme-text text-sm"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Audio Card */}
              <div className="border border-dashed border-slate-200 dark:border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center hover:border-blue-500/50 hover:bg-blue-500/5 transition cursor-pointer relative group h-[120px]">
                <input type="file" accept="audio/*" onChange={handleAudioChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <Mic size={24} className="theme-text-secondary group-hover:text-blue-400 mb-2" />
                <span className="text-xs font-semibold theme-text">Audio statement</span>
                {audioFile && <span className="text-[9px] text-blue-400 mt-1 truncate max-w-full px-1">{audioFile.name}</span>}
              </div>

              {/* Doc Card */}
              <div className="border border-dashed border-slate-200 dark:border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center hover:border-blue-500/50 hover:bg-blue-500/5 transition cursor-pointer relative group h-[120px]">
                <input type="file" accept=".pdf,.docx,.doc" onChange={handleDocChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <FileText size={24} className="theme-text-secondary group-hover:text-blue-400 mb-2" />
                <span className="text-xs font-semibold theme-text">Document (PDF/Doc)</span>
                {docFile && <span className="text-[9px] text-blue-400 mt-1 truncate max-w-full px-1">{docFile.name}</span>}
              </div>

              {/* Image Card */}
              <div className="border border-dashed border-slate-200 dark:border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center hover:border-blue-500/50 hover:bg-blue-500/5 transition cursor-pointer relative group h-[120px]">
                <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <Upload size={24} className="theme-text-secondary group-hover:text-blue-400 mb-2" />
                <span className="text-xs font-semibold theme-text">Image Evidence</span>
                {imageFile && <span className="text-[9px] text-blue-400 mt-1 truncate max-w-full px-1">{imageFile.name}</span>}
              </div>

              {/* Video Card */}
              <div className="border border-dashed border-slate-200 dark:border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center hover:border-blue-500/50 hover:bg-blue-500/5 transition cursor-pointer relative group h-[120px]">
                <input type="file" accept="video/*" onChange={handleVideoChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <Upload size={24} className="theme-text-secondary group-hover:text-blue-400 mb-2" />
                <span className="text-xs font-semibold theme-text">Video Footage</span>
                {videoFile && <span className="text-[9px] text-blue-400 mt-1 truncate max-w-full px-1">{videoFile.name}</span>}
              </div>
            </div>

            {/* Mic Record Button */}
            <div 
              onClick={recording ? stopRecording : startRecording}
              className={`border rounded-xl p-4 flex items-center justify-between cursor-pointer transition ${
                recording ? 'border-red-500 bg-red-500/10' : 'border-slate-200 dark:border-white/5 bg-white/2 hover:border-blue-500/55'
              }`}
            >
              <div className="flex items-center gap-3">
                <Mic size={20} className={recording ? 'text-red-500 animate-pulse' : 'theme-text-secondary'} />
                <div>
                  <span className="text-xs font-semibold block theme-text">Record Witness Audio</span>
                  <span className="text-[10px] theme-text-muted">Record straight from dashboard mic</span>
                </div>
              </div>
              {recording && (
                <div className="flex items-center gap-3">
                  <span className="text-xs text-red-400 font-mono font-bold">
                    {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                  </span>
                  <Square size={12} className="text-red-500 fill-red-500 animate-ping" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Officer Incident Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={5}
                disabled={!!audioFile || !!docFile || !!imageFile || !!videoFile}
                placeholder="Enter details of the offense manually (disabled if file uploaded)..."
                className="w-full px-4 py-3 rounded-lg glass-input theme-text text-sm disabled:opacity-30 disabled:cursor-not-allowed"
              />
            </div>

            <button
              onClick={runAIAnalysis}
              className="w-full py-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs font-mono tracking-wider uppercase transition-all shadow-lg shadow-blue-500/15 active:scale-[0.98] cursor-pointer"
            >
              Compile & Analyze with CrimeGPT AI
            </button>
          </div>
        </div>
      ) : (
        /* STEP 2: Advanced Case review workspace */
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: AI insights and timelines */}
          <div className="lg:col-span-4 space-y-6">
            {/* Risk Assessment */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-bold text-xs theme-text-secondary font-mono uppercase">AI Threat Matrix</h4>
                  <span className="text-[10px] theme-text-muted">Confidence: {Math.round(aiAnalysis.risk_confidence * 100)}%</span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono border ${
                  aiAnalysis.risk_level === 'High' ? 'bg-red-500/10 border-red-500/25 text-red-400' :
                  aiAnalysis.risk_level === 'Medium' ? 'bg-amber-500/10 border-amber-500/25 text-amber-400' :
                  'bg-blue-500/10 border-blue-500/25 text-blue-400'
                }`}>
                  {aiAnalysis.risk_level} Severity
                </span>
              </div>
              <p className="text-[11px] theme-text-secondary italic mb-4">"{aiAnalysis.risk_rationale}"</p>
              
              {/* Lists */}
              <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-white/5">
                <div>
                  <span className="text-[10px] font-bold theme-text-secondary uppercase tracking-wider block mb-1">Investigation Recommendations</span>
                  <ul className="list-disc pl-4 text-[10px] theme-text-secondary space-y-1">
                    {aiAnalysis.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                    <AlertTriangle size={10} />
                    <span>Missing Evidence Alerts</span>
                  </span>
                  <ul className="list-disc pl-4 text-[10px] theme-text-secondary space-y-1">
                    {aiAnalysis.missing_evidence.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
            </div>

            {/* Similar cases search */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10">
              <h4 className="font-bold text-xs theme-text-secondary font-mono uppercase mb-4 flex items-center gap-1.5">
                <ShieldAlert size={14} className="text-blue-500" />
                <span>Similar Approved Cases</span>
              </h4>
              <div className="space-y-3">
                {similarCases.length === 0 ? (
                  <span className="text-[10px] theme-text-muted block">No matching approved cases detected</span>
                ) : (
                  similarCases.map((sc, i) => (
                    <div key={i} className="p-3 bg-white/2 rounded-lg border border-slate-200 dark:border-white/5 space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold theme-text text-[11px] truncate max-w-[170px]">{sc.title}</span>
                        <span className="text-[10px] text-emerald-400 font-bold font-mono bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                          {sc.similarity_percentage}% match
                        </span>
                      </div>
                      <div className="flex justify-between text-[9px] theme-text-secondary font-mono">
                        <span>Class: {sc.classification}</span>
                        <span>Outcome: {sc.investigation_outcome.substring(0, 15)}...</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Tabbed Review Space */}
          <div className="lg:col-span-8 space-y-6">
            <div className="glass-panel rounded-2xl border border-slate-200 dark:border-white/10 shadow-2xl flex flex-col min-h-[500px]">
              
              {/* Tab selections */}
              <div className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 px-4 py-3 flex gap-2 overflow-x-auto scrollbar-none">
                <button 
                  onClick={() => setActiveWorkspaceTab('report')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono cursor-pointer ${activeWorkspaceTab === 'report' ? 'bg-blue-600 text-white' : 'theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5'}`}
                >
                  FIR Dossier
                </button>
                <button 
                  onClick={() => setActiveWorkspaceTab('entities')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono cursor-pointer ${activeWorkspaceTab === 'entities' ? 'bg-blue-600 text-white' : 'theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5'}`}
                >
                  Victims & Suspects
                </button>
                <button 
                  onClick={() => setActiveWorkspaceTab('items')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono cursor-pointer ${activeWorkspaceTab === 'items' ? 'bg-blue-600 text-white' : 'theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5'}`}
                >
                  Weapons & Vehicles
                </button>
                <button 
                  onClick={() => setActiveWorkspaceTab('law')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono cursor-pointer ${activeWorkspaceTab === 'law' ? 'bg-blue-600 text-white' : 'theme-text-secondary hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5'}`}
                >
                  Recommended Law
                </button>
              </div>

              {/* Tab Contents */}
              <div className="flex-1 p-6">
                
                {/* 1. Report and transcriptions workspace */}
                {activeWorkspaceTab === 'report' && (
                  <div className="space-y-4 h-full flex flex-col">
                    <div>
                      <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2 font-mono">Statement Transcription</label>
                      <textarea
                        value={transcription}
                        onChange={(e) => setTranscription(e.target.value)}
                        rows={4}
                        className="w-full px-4 py-3 rounded-lg glass-input theme-text text-xs font-mono"
                      />
                    </div>
                    <div className="flex-1 flex flex-col">
                      <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2 font-mono">Drafted legal FIR (English)</label>
                      <textarea
                        value={draftedReport}
                        onChange={(e) => setDraftedReport(e.target.value)}
                        className="w-full flex-1 min-h-[250px] px-4 py-3 rounded-lg glass-input theme-text text-xs font-mono"
                      />
                    </div>
                  </div>
                )}

                {/* 2. Suspect and Victims extracted info */}
                {activeWorkspaceTab === 'entities' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Victims */}
                    <div className="space-y-4">
                      <h4 className="font-bold text-xs font-mono uppercase theme-text-secondary border-b border-slate-200 dark:border-white/5 pb-2">Extracted Complainants / Victims</h4>
                      {victims.length === 0 ? (
                        <span className="text-xs theme-text-muted">No victims parsed</span>
                      ) : (
                        victims.map((v, i) => (
                          <div key={i} className="p-3 bg-white/2 rounded-lg border border-slate-200 dark:border-white/5 space-y-1 text-xs">
                            <div><span className="theme-text-secondary">Name:</span> <span className="font-semibold theme-text">{v.name}</span></div>
                            <div><span className="theme-text-secondary">Phone:</span> <span className="font-mono theme-text">{v.phone}</span></div>
                            <div><span className="theme-text-secondary">Aadhaar:</span> <span className="font-mono theme-text">{v.aadhaar}</span></div>
                            <div className="text-[10px] theme-text-muted text-right mt-1">Confidence: {Math.round((v.confidence_score || 0.95)*100)}%</div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Suspects */}
                    <div className="space-y-4">
                      <h4 className="font-bold text-xs font-mono uppercase theme-text-secondary border-b border-slate-200 dark:border-white/5 pb-2">Extracted Accused / Suspects</h4>
                      {suspects.length === 0 ? (
                        <span className="text-xs theme-text-muted">No suspects parsed</span>
                      ) : (
                        suspects.map((s, i) => (
                          <div key={i} className="p-3 bg-white/2 rounded-lg border border-slate-200 dark:border-white/5 space-y-1 text-xs">
                            <div><span className="theme-text-secondary">Identity:</span> <span className="font-semibold theme-text">{s.name}</span></div>
                            <div><span className="theme-text-secondary">Description:</span> <span className="theme-text-secondary">{s.description}</span></div>
                            <div className="text-[10px] theme-text-muted text-right mt-1">Confidence: {Math.round((s.confidence_score || 0.85)*100)}%</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 3. Items, Weapons and vehicle license plates */}
                {activeWorkspaceTab === 'items' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Weapons */}
                    <div className="space-y-4">
                      <h4 className="font-bold text-xs font-mono uppercase theme-text-secondary border-b border-slate-200 dark:border-white/5 pb-2">Extracted Weapons</h4>
                      {weapons.length === 0 ? (
                        <span className="text-xs theme-text-muted">No weapon items identified</span>
                      ) : (
                        <ul className="list-disc pl-4 text-xs space-y-1">
                          {weapons.map((w, i) => <li key={i} className="text-gray-200">{w}</li>)}
                        </ul>
                      )}
                    </div>

                    {/* Vehicles */}
                    <div className="space-y-4">
                      <h4 className="font-bold text-xs font-mono uppercase theme-text-secondary border-b border-slate-200 dark:border-white/5 pb-2">Extracted Vehicles</h4>
                      {vehicles.length === 0 ? (
                        <span className="text-xs theme-text-muted">No vehicle registrations identified</span>
                      ) : (
                        <ul className="list-disc pl-4 text-xs space-y-1">
                          {vehicles.map((v, i) => <li key={i} className="text-gray-200 font-mono">{v}</li>)}
                        </ul>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. IPC / BNS Legal Recommendations */}
                {activeWorkspaceTab === 'law' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-xs font-mono uppercase theme-text-secondary">Invoked Section Codes</h4>
                      <button
                        onClick={handleAddSection}
                        className="px-2 py-1 bg-slate-100 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/10 rounded text-[10px] text-blue-400 transition cursor-pointer"
                      >
                        + Add Custom Section
                      </button>
                    </div>

                    <div className="space-y-4 max-h-[350px] overflow-y-auto">
                      {sections.map((sec, idx) => (
                        <div
                          key={idx}
                          className={`p-4 rounded-xl border transition ${
                            editingSectionIdx === idx ? 'border-blue-500 bg-blue-500/5' : 'border-slate-200 dark:border-white/5 bg-white/2 hover:border-slate-200 dark:border-white/10'
                          }`}
                        >
                          {editingSectionIdx === idx ? (
                            <div className="space-y-3">
                              <input
                                type="text"
                                value={editSecData.section}
                                onChange={(e) => setEditSecData({ ...editSecData, section: e.target.value })}
                                className="w-full px-3 py-1.5 rounded glass-input text-xs"
                              />
                              <input
                                type="text"
                                value={editSecData.offense}
                                onChange={(e) => setEditSecData({ ...editSecData, offense: e.target.value })}
                                className="w-full px-3 py-1.5 rounded glass-input text-xs"
                              />
                              <textarea
                                value={editSecData.description}
                                onChange={(e) => setEditSecData({ ...editSecData, description: e.target.value })}
                                rows={2}
                                className="w-full px-3 py-1.5 rounded glass-input text-xs"
                              />
                              <textarea
                                value={editSecData.rationale}
                                onChange={(e) => setEditSecData({ ...editSecData, rationale: e.target.value })}
                                rows={2}
                                className="w-full px-3 py-1.5 rounded glass-input text-xs"
                              />
                              <div className="flex items-center gap-2">
                                <label className="text-[10px] theme-text-secondary">Confidence Match:</label>
                                <input
                                  type="range"
                                  min={0.1}
                                  max={1.0}
                                  step={0.05}
                                  value={editSecData.confidence_score}
                                  onChange={(e) => setEditSecData({ ...editSecData, confidence_score: parseFloat(e.target.value) })}
                                  className="w-[100px] cursor-pointer"
                                />
                                <span className="text-[10px] theme-text font-mono">{Math.round(editSecData.confidence_score * 100)}%</span>
                              </div>
                              <div className="flex justify-end gap-2 mt-2">
                                <button onClick={() => setEditingSectionIdx(null)} className="px-2.5 py-1 text-[10px] rounded border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5">Cancel</button>
                                <button onClick={handleSaveSectionEdit} className="px-2.5 py-1 text-[10px] rounded bg-blue-600 text-white font-semibold">Save Changes</button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="flex justify-between items-start">
                                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                                  {sec.section}
                                </span>
                                <div className="flex gap-2">
                                  <span className="text-[10px] text-emerald-400 font-mono font-bold">
                                    Conf: {Math.round((sec.confidence_score || 0.95)*100)}%
                                  </span>
                                  <button onClick={() => handleEditSectionClick(idx)} className="theme-text-secondary hover:theme-text transition"><Edit2 size={12} /></button>
                                  <button onClick={() => handleDeleteSection(idx)} className="theme-text-secondary hover:text-red-400 transition"><Trash2 size={12} /></button>
                                </div>
                              </div>
                              <h4 className="font-bold text-sm mt-2 theme-text">{sec.offense}</h4>
                              <p className="text-xs theme-text-secondary mt-1">{sec.description}</p>
                              <p className="text-[10px] text-amber-500 italic mt-2 font-mono">Rationale: {sec.rationale}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              {/* Action buttons footer */}
              <div className="flex justify-end gap-3 p-6 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/20">
                <button
                  onClick={() => handleSave('Draft')}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 theme-text-secondary font-medium text-xs transition cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  onClick={() => handleSave('Under_Review')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-lg shadow-blue-500/10 active:scale-95 cursor-pointer"
                >
                  <Check size={14} />
                  <span>Submit for Review</span>
                </button>
              </div>

            </div>
          </div>

        </div>
      )}
    </div>
  );
}

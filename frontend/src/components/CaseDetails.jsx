import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import CaseChatbot from './CaseChatbot';
import { 
  ArrowLeft, ShieldAlert, Award, FileText, Check, AlertTriangle, 
  Printer, ShieldCheck, Lock, Upload, Key, Play, Pause, Download 
} from 'lucide-react';

export default function CaseDetails({ caseId, user, onBack, onStatusChange }) {
  const [caseObj, setCaseObj] = useState(null);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [editableReport, setEditableReport] = useState('');
  
  // File upload state for adding new evidence
  const [uploadingFile, setUploadingFile] = useState(false);
  const [newFile, setNewFile] = useState(null);

  // Audio and File handling states
  const [playingAudioId, setPlayingAudioId] = useState(null);
  const [audioUrls, setAudioUrls] = useState({});
  const [activeAudioElement, setActiveAudioElement] = useState(null);
  const [previewUrls, setPreviewUrls] = useState({});
  const [activePreviewId, setActivePreviewId] = useState(null);

  // Cleanup blob URLs on unmount to prevent leaks
  useEffect(() => {
    return () => {
      if (activeAudioElement) {
        activeAudioElement.pause();
      }
      Object.values(audioUrls).forEach(url => URL.revokeObjectURL(url));
      Object.values(previewUrls).forEach(url => URL.revokeObjectURL(url));
    };
  }, [audioUrls, previewUrls, activeAudioElement]);

  const handleTogglePreview = async (evidenceId) => {
    if (activePreviewId === evidenceId) {
      setActivePreviewId(null);
      return;
    }

    let url = previewUrls[evidenceId];
    if (!url) {
      try {
        const response = await api.get(`/api/cases/${caseId}/evidence/${evidenceId}`, {
          responseType: 'blob'
        });
        url = URL.createObjectURL(response.data);
        setPreviewUrls(prev => ({ ...prev, [evidenceId]: url }));
      } catch (err) {
        console.error("Error fetching preview file:", err);
        alert("Failed to load evidence preview from secure locker.");
        return;
      }
    }
    setActivePreviewId(evidenceId);
  };

  const handlePlayAudio = async (evidenceId) => {
    if (playingAudioId === evidenceId) {
      if (activeAudioElement) {
        activeAudioElement.pause();
      }
      setPlayingAudioId(null);
      return;
    }

    if (activeAudioElement) {
      activeAudioElement.pause();
    }

    let url = audioUrls[evidenceId];
    if (!url) {
      try {
        const response = await api.get(`/api/cases/${caseId}/evidence/${evidenceId}`, {
          responseType: 'blob'
        });
        url = URL.createObjectURL(response.data);
        setAudioUrls(prev => ({ ...prev, [evidenceId]: url }));
      } catch (err) {
        console.error("Error fetching audio file:", err);
        alert("Failed to load audio file from secure locker.");
        return;
      }
    }

    const audio = new Audio(url);
    audio.onended = () => {
      setPlayingAudioId(null);
    };
    audio.play();
    setActiveAudioElement(audio);
    setPlayingAudioId(evidenceId);
  };

  const handleDownloadFile = async (evidenceId, filename) => {
    try {
      const response = await api.get(`/api/cases/${caseId}/evidence/${evidenceId}`, {
        responseType: 'blob'
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading file:", err);
      alert("Failed to download file from secure locker.");
    }
  };

  const fetchCase = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/api/cases/${caseId}`);
      setCaseObj(response.data);
      setEditableReport(response.data.drafted_report || '');
    } catch (error) {
      console.error("Error fetching case details:", error);
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchCase();
  }, [fetchCase]);

  const handleSaveReport = async () => {
    try {
      await api.put(`/api/cases/${caseId}`, {
        title: caseObj.title,
        drafted_report: editableReport
      });
      alert("FIR Draft report updated successfully.");
      fetchCase();
    } catch (error) {
      console.error("Failed to update report:", error);
      alert("Failed to save report.");
    }
  };

  const handleSubmitForReview = async () => {
    try {
      await api.put(`/api/cases/${caseId}`, {
        title: caseObj.title,
        drafted_report: editableReport,
        status: 'Under_Review'
      });
      alert("FIR submitted for supervisor review successfully.");
      fetchCase();
      if (onStatusChange) onStatusChange();
    } catch (error) {
      console.error("Failed to submit case for review:", error);
      alert("Failed to submit case for review.");
    }
  };

  const handleApprove = async () => {
    try {
      await api.post(`/api/cases/${caseId}/approve`);
      alert("FIR Approved and signed successfully.");
      fetchCase();
      onStatusChange();
    } catch (error) {
      console.error("Approve error:", error);
      alert("Failed to approve FIR.");
    }
  };

  const handleRequestChanges = async (e) => {
    e.preventDefault();
    if (!remarks.trim()) {
      alert("Please enter revision remarks for the officer.");
      return;
    }
    try {
      const formData = new FormData();
      formData.append('remarks', remarks);
      await api.post(`/api/cases/${caseId}/needs-changes`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert("Revisions requested successfully.");
      setRemarks('');
      fetchCase();
      onStatusChange();
    } catch (error) {
      console.error("Changes error:", error);
      alert("Failed to update status.");
    }
  };

  const handleCloseCase = async () => {
    try {
      await api.post(`/api/cases/${caseId}/close`);
      alert("Case has been marked as closed.");
      fetchCase();
      onStatusChange();
    } catch (error) {
      console.error("Close error:", error);
      alert("Failed to close case.");
    }
  };

  const handleUploadEvidence = async (e) => {
    e.preventDefault();
    if (!newFile) return;
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', newFile);
      await api.post(`/api/cases/${caseId}/evidence`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert("Evidence file uploaded successfully.");
      setNewFile(null);
      fetchCase();
    } catch (error) {
      console.error("Evidence upload failed:", error);
      alert("Failed to upload evidence.");
    } finally {
      setUploadingFile(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center theme-text-secondary">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
        <span className="font-mono text-sm">Accessing secure case files...</span>
      </div>
    );
  }

  if (!caseObj) return <div className="text-center py-12">Case not found.</div>;

  const isOfficer = user?.role === 'Officer';
  const isInvestigator = user?.role === 'Investigator';
  const canEdit = isInvestigator || (isOfficer && (caseObj.status === 'Draft' || caseObj.status === 'Needs_Changes'));

  return (
    <div className="min-h-screen theme-bg theme-text p-6 relative">
      
      {/* Top Header Actions */}
      <div className="max-w-7xl mx-auto flex items-center justify-between mb-8 print:hidden">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 theme-text-secondary hover:theme-text hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 transition text-sm cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Dashboard</span>
        </button>

        <div className="flex gap-3">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 text-xs theme-text-secondary font-mono transition cursor-pointer"
          >
            <Printer size={14} />
            <span>Print FIR Dossier</span>
          </button>
        </div>
      </div>

      {/* PRINT-ONLY HEADER BANNER */}
      <div className="hidden print:flex flex-col items-center text-center border-b-2 border-black pb-6 mb-8 text-black">
        {/* SVG Police Badge Logo */}
        <svg className="w-16 h-16 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
        <h1 className="text-2xl font-bold tracking-wide">POLICE DEPARTMENT JURISDICTION</h1>
        <h2 className="text-sm font-semibold">FIRST INFORMATION REPORT (FIR) REPORT DOSSIER</h2>
        <span className="text-[10px] text-gray-700 font-mono mt-1">VERIFICATION CODE: {caseObj.qr_code_data || "PENDING"}</span>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top summary bar */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold theme-text">{caseObj.title}</h2>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                caseObj.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                caseObj.status === 'Under_Review' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                caseObj.status === 'Needs_Changes' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                'bg-gray-500/15 theme-text-secondary border border-slate-200 dark:border-white/5'
              }`}>
                {caseObj.status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs theme-text-secondary mt-1 font-mono">Case Ref ID: C-GPT-{caseObj.id.toString().padStart(4, '0')} | Category: {caseObj.classification}</p>
          </div>

          <div className="flex gap-4 text-xs">
            <div>
              <span className="text-[9px] theme-text-secondary font-bold block uppercase tracking-wider">Logged By</span>
              <span className="font-semibold theme-text">{caseObj.creator.username}</span>
            </div>
            {caseObj.approver && (
              <div>
                <span className="text-[9px] theme-text-secondary font-bold block uppercase tracking-wider">Verified By</span>
                <span className="font-semibold theme-text">{caseObj.approver.username}</span>
              </div>
            )}
            <div>
              <span className="text-[9px] theme-text-secondary font-bold block uppercase tracking-wider">Filed Date</span>
              <span className="font-semibold theme-text">{new Date(caseObj.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Supervisor Remarks Box if available */}
        {caseObj.supervisor_remarks && (
          <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 text-xs text-red-400 flex gap-2.5 items-start">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold uppercase tracking-wider text-[10px]">Supervisor Revisions Required</h4>
              <p className="mt-1 theme-text-secondary">{caseObj.supervisor_remarks}</p>
            </div>
          </div>
        )}

        {/* PRINT ONLY CASE META */}
        <div className="hidden print:block border border-black p-4 rounded text-xs space-y-2 text-black mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div><strong>District / Location:</strong> {caseObj.location || 'Koramangala Precinct'}</div>
            <div><strong>Filed On:</strong> {new Date(caseObj.created_at).toLocaleString()}</div>
            <div><strong>Complainant Phone:</strong> {caseObj.phone || 'N/A'}</div>
            <div><strong>Complainant Aadhaar:</strong> {caseObj.aadhaar || 'N/A'}</div>
            <div><strong>Vehicle Number:</strong> {caseObj.vehicle_number || 'N/A'}</div>
          </div>
        </div>

        {/* MAIN SIDE-BY-SIDE REVIEW WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
          
          {/* Column 1: Original Notes & Evidence locker */}
          <div className="space-y-6">
            <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col h-[280px]">
              <h3 className="font-bold text-xs theme-text-secondary font-mono uppercase mb-3 flex items-center gap-1.5">
                <FileText size={14} className="text-blue-500" />
                <span>Original Incident Notes</span>
              </h3>
              <textarea
                readOnly
                value={caseObj.raw_input_notes || ''}
                className="w-full flex-grow p-3 rounded-lg bg-slate-950/40 theme-text-secondary text-xs font-mono border border-slate-200 dark:border-white/5 resize-none outline-none"
              />
            </div>

            {/* Evidence Locker */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col min-h-[300px]">
              <h3 className="font-bold text-xs theme-text-secondary font-mono uppercase mb-4 flex items-center gap-1.5">
                <Lock size={14} className="text-blue-500" />
                <span>Evidence Locker</span>
              </h3>
              
              <div className="flex-grow space-y-3 max-h-[220px] overflow-y-auto pr-1">
                {caseObj.evidence_locker.length === 0 ? (
                  <span className="text-[10px] theme-text-muted block italic">Locker is currently empty</span>
                ) : (
                  caseObj.evidence_locker.map((ev) => (
                    <div key={ev.id} className="p-3 bg-white/2 rounded-lg border border-slate-200 dark:border-white/5 space-y-1.5 text-[10px]">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold theme-text truncate max-w-[130px]">{ev.filename}</span>
                        <span className="text-[8px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wider">{ev.file_type}</span>
                      </div>
                      
                      {ev.tampered ? (
                        <div className="flex items-center gap-1 text-red-400 font-bold font-mono text-[9px] mt-1 bg-red-500/10 border border-red-500/20 p-1 rounded">
                          <ShieldAlert size={11} />
                          <span>⚠ Evidence Integrity Failed</span>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="theme-text-secondary space-y-0.5">
                            <div><span className="text-[8px] theme-text-muted">HASH:</span> <span className="font-mono">{ev.file_hash.substring(0, 16)}...</span></div>
                            <div><span className="text-[8px] theme-text-muted">UPLOADED:</span> {new Date(ev.upload_timestamp).toLocaleDateString()} by {ev.uploader.username}</div>
                          </div>
                                                    {/* File Actions */}
                          <div className="flex flex-col gap-2 pt-1 border-t border-slate-200 dark:border-white/5">
                            <div className="flex items-center gap-2">
                              {ev.file_type === 'Audio' && (
                                <button
                                  type="button"
                                  onClick={() => handlePlayAudio(ev.id)}
                                  className="flex items-center gap-1 px-2 py-1 rounded bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 font-medium font-mono text-[9px] border border-blue-500/20 transition cursor-pointer"
                                >
                                  {playingAudioId === ev.id ? (
                                    <>
                                      <Pause size={10} />
                                      <span>PAUSE</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play size={10} />
                                      <span>PLAY AUDIO</span>
                                    </>
                                  )}
                                </button>
                              )}

                              {(ev.file_type === 'Image' || ev.file_type === 'Video') && (
                                <button
                                  type="button"
                                  onClick={() => handleTogglePreview(ev.id)}
                                  className="flex items-center gap-1 px-2 py-1 rounded bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 font-medium font-mono text-[9px] border border-indigo-500/20 transition cursor-pointer"
                                >
                                  {activePreviewId === ev.id ? 'HIDE PREVIEW' : 'VIEW EVIDENCE'}
                                </button>
                              )}
                              
                              <button
                                type="button"
                                onClick={() => handleDownloadFile(ev.id, ev.filename)}
                                className="flex items-center gap-1 px-2 py-1 rounded bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 theme-text-secondary font-medium font-mono text-[9px] border border-slate-200 dark:border-white/10 transition cursor-pointer"
                              >
                                <Download size={10} />
                                <span>DOWNLOAD</span>
                              </button>
                            </div>

                            {/* Inline Media Preview Display */}
                            {activePreviewId === ev.id && previewUrls[ev.id] && (
                              <div className="mt-2 rounded-lg border border-slate-200 dark:border-white/10 overflow-hidden bg-black/40 p-1 flex justify-center items-center">
                                {ev.file_type === 'Image' && (
                                  <img
                                    src={previewUrls[ev.id]}
                                    alt={ev.filename}
                                    className="max-w-full max-h-[180px] object-contain rounded"
                                  />
                                )}
                                {ev.file_type === 'Video' && (
                                  <video
                                    src={previewUrls[ev.id]}
                                    controls
                                    className="max-w-full max-h-[180px] rounded"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Upload evidence form inside locker */}
              {isOfficer && (caseObj.status === 'Draft' || caseObj.status === 'Needs_Changes') && (
                <form onSubmit={handleUploadEvidence} className="mt-4 pt-3 border-t border-slate-200 dark:border-white/5 flex gap-2">
                  <div className="relative flex-grow">
                    <input
                      type="file"
                      required
                      onChange={(e) => setNewFile(e.target.files[0])}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                    />
                    <div className="w-full px-3 py-2 rounded-lg glass-input text-[10px] theme-text-secondary flex items-center justify-between border border-dashed border-slate-200 dark:border-white/10 hover:border-blue-500/40">
                      <span>{newFile ? newFile.name.substring(0, 15) + '...' : 'Upload Evidence...'}</span>
                      <Upload size={10} />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={uploadingFile || !newFile}
                    className="px-2.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[10px] disabled:opacity-40 transition cursor-pointer"
                  >
                    Send
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Column 2: Verbatim AI transcription */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col h-[600px]">
            <h3 className="font-bold text-xs theme-text-secondary font-mono uppercase mb-3 flex items-center gap-1.5">
              <Award size={14} className="text-blue-500" />
              <span>AI Audio Transcription</span>
            </h3>
            <textarea
              readOnly
              value={caseObj.transcription || 'No transcription generated.'}
              className="w-full flex-grow p-3 rounded-lg bg-slate-950/40 theme-text-secondary text-xs font-mono border border-slate-200 dark:border-white/5 resize-none outline-none leading-relaxed"
            />
          </div>

          {/* Column 3: Editable FIR Report */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-col h-[600px]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-xs theme-text-secondary font-mono uppercase flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-500" />
                <span>Editable FIR Report (English)</span>
              </h3>
               {canEdit && (
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={handleSaveReport}
                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    Save Draft
                  </button>
                  {(caseObj.status === 'Draft' || caseObj.status === 'Needs_Changes') && (
                    <button
                      onClick={handleSubmitForReview}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 theme-text rounded text-[10px] font-semibold transition cursor-pointer whitespace-nowrap"
                    >
                      Submit for Review
                    </button>
                  )}
                </div>
              )}
            </div>
            <textarea
              readOnly={!canEdit}
              value={editableReport}
              onChange={(e) => setEditableReport(e.target.value)}
              className={`w-full flex-grow p-3 rounded-lg bg-slate-950/40 text-xs font-mono border border-slate-200 dark:border-white/5 resize-none outline-none leading-relaxed ${
                canEdit ? 'theme-text border-emerald-500/20 focus:border-emerald-500' : 'theme-text-secondary cursor-not-allowed'
              }`}
            />
          </div>

        </div>

        {/* PRINT ONLY PRINT OUT REPORT WORKSPACE */}
        <div className="hidden print:block text-black text-xs font-mono space-y-4">
          <div className="border-b border-black pb-2">
            <h3 className="font-bold uppercase">1. Speech Transcription</h3>
            <p className="mt-1 leading-relaxed whitespace-pre-wrap">{caseObj.transcription || 'N/A'}</p>
          </div>
          <div className="border-b border-black pb-2">
            <h3 className="font-bold uppercase">2. Official First Information Report</h3>
            <p className="mt-1 leading-relaxed whitespace-pre-wrap">{caseObj.drafted_report || 'N/A'}</p>
          </div>
          <div className="border-b border-black pb-2">
            <h3 className="font-bold uppercase">3. Recommended Legal Sections</h3>
            <table className="w-full text-left mt-2 border-collapse">
              <thead>
                <tr className="border-b border-black">
                  <th className="py-1">Section Code</th>
                  <th className="py-1">Offense</th>
                  <th className="py-1">Rationale</th>
                </tr>
              </thead>
              <tbody>
                {caseObj.recommended_sections?.map((sec, idx) => (
                  <tr key={idx} className="border-b border-gray-300">
                    <td className="py-1 font-bold">{sec.section}</td>
                    <td className="py-1">{sec.offense}</td>
                    <td className="py-1 italic">{sec.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-b border-black pb-2">
            <h3 className="font-bold uppercase">4. Evidence Locker Manifest</h3>
            <table className="w-full text-left mt-2 border-collapse">
              <thead>
                <tr className="border-b border-black">
                  <th className="py-1">Filename</th>
                  <th className="py-1">Type</th>
                  <th className="py-1">SHA-256 Hash</th>
                </tr>
              </thead>
              <tbody>
                {caseObj.evidence_locker?.map((ev, idx) => (
                  <tr key={idx} className="border-b border-gray-300">
                    <td className="py-1">{ev.filename}</td>
                    <td className="py-1">{ev.file_type}</td>
                    <td className="py-1 font-mono">{ev.file_hash} {ev.tampered && "(⚠ TAMPERED/FAILED)"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* WORKFLOW STATUS ACTIONS PANEL */}
        {isInvestigator && caseObj.status === 'Under_Review' && (
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-white/10 grid grid-cols-1 md:grid-cols-2 gap-6 print:hidden">
            <div>
              <h3 className="font-mono font-bold text-xs uppercase tracking-wider theme-text-secondary mb-4 flex items-center gap-1">
                <Key size={14} className="text-emerald-500" />
                <span>Verification Authorization Authority</span>
              </h3>
              
              <div className="space-y-4">
                <p className="text-xs theme-text-secondary leading-relaxed">
                  As the approving authority, verifying this case will apply your digital signature stamp to the official report and lock the files to protect database integrity.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleApprove}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition active:scale-95 cursor-pointer shadow-lg shadow-emerald-500/10"
                  >
                    <Check size={14} />
                    <span>Approve & Sign FIR</span>
                  </button>
                  <button
                    onClick={handleCloseCase}
                    className="px-4 py-2.5 rounded-lg border border-white/15 hover:bg-slate-100 dark:hover:bg-slate-100 dark:bg-white/5 theme-text-secondary font-semibold text-xs transition cursor-pointer"
                  >
                    Mark Case Closed
                  </button>
                </div>
              </div>
            </div>

            {/* Revision Request Form */}
            <form onSubmit={handleRequestChanges} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold theme-text-secondary uppercase tracking-wider mb-2">Revision Remarks (Required for rejection)</label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={2}
                  required
                  placeholder="State the corrections or additional evidence that the officer must append..."
                  className="w-full px-3 py-2 rounded-lg glass-input theme-text text-xs font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-red-600 hover:bg-red-500 theme-text font-bold text-xs rounded-lg shadow-lg shadow-red-500/10 transition active:scale-95 cursor-pointer"
              >
                Request Revisions (Needs Changes)
              </button>
            </form>
          </div>
        )}

        {/* DIGITAL SIGNATURE VERIFICATION STAMP */}
        {caseObj.status === 'Approved' && caseObj.digital_signature && (
          <div className="p-6 border border-emerald-500/20 bg-emerald-500/5 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Award size={24} />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-emerald-400 uppercase tracking-wider font-mono">CrimeGPT Secure Digital Stamp Verified</h4>
                <p className="theme-text-secondary mt-1">Signed by verified supervisor: <span className="font-semibold theme-text font-mono">{caseObj.digital_signature.signed_by}</span></p>
                <p className="theme-text-muted text-[10px] font-mono">Timestamp: {new Date(caseObj.digital_signature.timestamp).toUTCString()}</p>
                <p className="theme-text-muted text-[10px] font-mono select-all">HASH KEY: {caseObj.digital_signature.hash}</p>
              </div>
            </div>

            {/* Custom SVG QR Code rendering (100% offline-compatible) */}
            <div className="w-20 h-20 bg-white p-1 rounded-lg flex items-center justify-center shrink-0 shadow-lg select-none">
              <svg className="w-full h-full text-black" viewBox="0 0 29 29" fill="currentColor">
                {/* Simulated high-fidelity QR outer border coordinates */}
                <rect x="0" y="0" width="7" height="7" />
                <rect x="1" y="1" width="5" height="5" fill="white" />
                <rect x="2" y="2" width="3" height="3" />
                
                <rect x="22" y="0" width="7" height="7" />
                <rect x="23" y="1" width="5" height="5" fill="white" />
                <rect x="24" y="2" width="3" height="3" />

                <rect x="0" y="22" width="7" height="7" />
                <rect x="1" y="23" width="5" height="5" fill="white" />
                <rect x="2" y="24" width="3" height="3" />

                {/* Simulated interior blocks */}
                <rect x="10" y="2" width="3" height="2" />
                <rect x="15" y="1" width="2" height="4" />
                <rect x="19" y="3" width="2" height="1" />
                <rect x="9" y="8" width="2" height="2" />
                <rect x="13" y="10" width="3" height="3" />
                <rect x="18" y="9" width="4" height="2" />
                <rect x="10" y="15" width="2" height="4" />
                <rect x="15" y="17" width="5" height="2" />
                <rect x="22" y="14" width="4" height="4" />
                <rect x="25" y="22" width="3" height="3" />
              </svg>
            </div>
          </div>
        )}

      </div>

      {/* Case Chatbot Floating overlay widget */}
      <CaseChatbot caseId={caseObj.id} />
    </div>
  );
}

import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, RefreshCw, Mail, Download, UserPlus, Users, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const apiBase = `http://${window.location.hostname}:8000`;

function TabBtn({ active, onClick, icon: Icon, label }) {
    return (
        <button onClick={onClick} style={{
            flex: 1, padding: '16px 12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            border: 'none', cursor: 'pointer',
            background: active ? '#fff' : 'transparent',
            color: active ? '#8b5cf6' : '#94a3b8',
            fontWeight: 700, fontSize: 14,
            borderRadius: 10, margin: 4,
            boxShadow: active ? '0 2px 8px rgba(139,92,246,0.12)' : 'none',
            transition: 'all 0.22s ease', fontFamily: 'Inter, sans-serif',
        }}>
            <Icon size={16} style={{ color: active ? '#8b5cf6' : '#94a3b8' }} />
            {label}
        </button>
    );
}

function InputField({ label, type = 'text', value, onChange, placeholder, required }) {
    const [focused, setFocused] = useState(false);
    return (
        <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 6, fontFamily: 'Inter, sans-serif' }}>
                {label} {required && <span style={{ color: '#f43f5e' }}>*</span>}
            </label>
            <input type={type} value={value} onChange={onChange} placeholder={placeholder} required={required}
                onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                style={{
                    width: '100%', padding: '13px 16px',
                    border: `1.5px solid ${focused ? '#8b5cf6' : '#e2e8f0'}`,
                    borderRadius: 12, outline: 'none', fontSize: 14, fontWeight: 500, color: '#0f172a',
                    background: focused ? '#fdfafe' : '#fff',
                    boxShadow: focused ? '0 0 0 4px rgba(139,92,246,0.1)' : 'none',
                    transition: 'all 0.2s', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box',
                }} />
        </div>
    );
}

export default function AdminInviteFaculty() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('single');
    const [singleName, setSingleName] = useState('');
    const [singleEmail, setSingleEmail] = useState('');
    const [singleStatus, setSingleStatus] = useState('idle');
    const [singleMessage, setSingleMessage] = useState('');
    const [file, setFile] = useState(null);
    const [bulkStatus, setBulkStatus] = useState('idle');
    const [bulkResults, setBulkResults] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);

    const handleSingleInvite = async (e) => {
        e.preventDefault();
        setSingleStatus('loading'); setSingleMessage('');
        try {
            const res = await fetch(`${apiBase}/api/invitations/send/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Token ${user?.token}` },
                body: JSON.stringify({ name: singleName, email: singleEmail, role: 'faculty', frontend_url: window.location.origin }),
            });
            const data = await res.json();
            if (res.ok) { setSingleStatus('success'); setSingleMessage(`Faculty invitation sent to ${data.email}`); setSingleName(''); setSingleEmail(''); }
            else { setSingleStatus('error'); setSingleMessage(data.error || 'Failed to send invitation'); }
        } catch { setSingleStatus('error'); setSingleMessage('Network error.'); }
    };

    const handleDrag = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(e.type === 'dragenter' || e.type === 'dragover'); };
    const handleDrop = (e) => {
        e.preventDefault(); e.stopPropagation(); setDragActive(false);
        const f = e.dataTransfer.files[0];
        if (f?.name.endsWith('.csv')) { setFile(f); setBulkStatus('idle'); setBulkResults(null); }
        else { setBulkStatus('error'); setBulkResults({ error: 'Please upload a valid CSV file.' }); }
    };

    const handleBulkUpload = async () => {
        if (!file) return;
        setBulkStatus('loading');
        const fd = new FormData();
        fd.append('file', file); fd.append('role', 'faculty'); fd.append('frontend_url', window.location.origin);
        try {
            const res = await fetch(`${apiBase}/api/invitations/bulk/`, {
                method: 'POST', headers: { 'Authorization': `Token ${user?.token}` }, body: fd,
            });
            const data = await res.json();
            if (res.ok) { setBulkStatus('success'); setBulkResults(data); setFile(null); setShowSuccessModal(true); }
            else { setBulkStatus('error'); setBulkResults({ error: data.error || 'Upload failed' }); }
        } catch { setBulkStatus('error'); setBulkResults({ error: 'Network error.' }); }
    };

    const downloadTemplate = () => {
        const a = document.createElement('a');
        a.href = encodeURI('data:text/csv;charset=utf-8,email,name,role\nprof.smith@example.com,John Smith,faculty');
        a.download = 'faculty_invite_template.csv';
        document.body.appendChild(a); a.click(); a.remove();
    };

    return (
        <div style={{ maxWidth: 860, margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.5px' }}>Invite Faculty</h1>
                <p style={{ fontSize: 14, color: '#64748b', margin: '4px 0 0', fontWeight: 500 }}>Onboard new faculty members with secure invitations</p>
            </div>

            <div className="admin-glass-card" style={{ overflow: 'hidden' }}>
                {/* Tabs - violet theme for faculty */}
                <div style={{ display: 'flex', background: 'rgba(245,243,255,0.8)', padding: 4, borderBottom: '1px solid #ede9fe' }}>
                    <TabBtn active={activeTab === 'single'} onClick={() => setActiveTab('single')} icon={UserPlus} label="Single Invite" />
                    <TabBtn active={activeTab === 'bulk'} onClick={() => setActiveTab('bulk')} icon={Users} label="Bulk Import" />
                </div>

                <div style={{ padding: '36px 40px' }}>
                    {activeTab === 'single' ? (
                        <div style={{ maxWidth: 440, margin: '0 auto' }}>
                            <div style={{ textAlign: 'center', marginBottom: 28 }}>
                                <div style={{
                                    width: 64, height: 64, borderRadius: 18, margin: '0 auto 12px',
                                    background: 'linear-gradient(135deg,#8b5cf6,#a855f7)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    boxShadow: '0 8px 24px rgba(139,92,246,0.3)',
                                }}>
                                    <Mail size={28} style={{ color: '#fff' }} />
                                </div>
                                <h2 style={{ fontWeight: 900, fontSize: 18, color: '#0f172a', margin: 0 }}>Send Faculty Invitation</h2>
                                <p style={{ fontSize: 13, color: '#94a3b8', margin: '6px 0 0' }}>Enter faculty details to send a secure onboarding link</p>
                            </div>

                            <form onSubmit={handleSingleInvite} style={{
                                background: '#fdf4ff', padding: '24px', borderRadius: 16,
                                border: '1px solid #ede9fe', display: 'flex', flexDirection: 'column', gap: 16,
                            }}>
                                <InputField label="Faculty Full Name" value={singleName} onChange={e => setSingleName(e.target.value)} placeholder="e.g. Dr. Robert Wilson" />
                                <InputField label="Email Address" type="email" required value={singleEmail} onChange={e => setSingleEmail(e.target.value)} placeholder="faculty@university.edu" />

                                {singleMessage && (
                                    <div style={{
                                        padding: '12px 14px', borderRadius: 12, fontSize: 13, fontWeight: 600,
                                        display: 'flex', alignItems: 'center', gap: 10,
                                        background: singleStatus === 'success' ? '#f0fdf4' : '#fff1f2',
                                        color: singleStatus === 'success' ? '#166534' : '#9f1239',
                                        border: `1px solid ${singleStatus === 'success' ? '#bbf7d0' : '#fecdd3'}`,
                                        animation: 'fadeSlideUp 0.3s ease',
                                    }}>
                                        {singleStatus === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                                        {singleMessage}
                                    </div>
                                )}

                                <button type="submit" disabled={singleStatus === 'loading'} style={{
                                    width: '100%', padding: '14px 0', borderRadius: 12, border: 'none',
                                    background: singleStatus === 'loading' ? '#ede9fe' : 'linear-gradient(135deg,#8b5cf6,#a855f7)',
                                    color: singleStatus === 'loading' ? '#94a3b8' : '#fff',
                                    fontWeight: 800, fontSize: 15, cursor: 'pointer',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                                    boxShadow: singleStatus === 'loading' ? 'none' : '0 6px 24px rgba(139,92,246,0.35)',
                                    transition: 'all 0.2s', fontFamily: 'Inter, sans-serif',
                                }}>
                                    {singleStatus === 'loading' ? <><RefreshCw size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> Sending…</> : <><Mail size={17} /> Send Faculty Invite</>}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <div style={{ maxWidth: 560, margin: '0 auto' }}>
                            <div style={{ textAlign: 'center', marginBottom: 24 }}>
                                <h2 style={{ fontWeight: 900, fontSize: 18, color: '#0f172a', margin: 0 }}>Bulk Faculty Import</h2>
                                <p style={{ fontSize: 13, color: '#94a3b8', margin: '6px 0 0' }}>Upload CSV with faculty email and name columns</p>
                            </div>

                            <button onClick={downloadTemplate} style={{
                                width: '100%', padding: '11px 0', borderRadius: 12, marginBottom: 16,
                                border: '1.5px solid #ede9fe', background: '#fdf4ff',
                                fontWeight: 700, fontSize: 13, color: '#7c3aed', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                                fontFamily: 'Inter, sans-serif', transition: 'all 0.2s',
                            }}
                                onMouseEnter={e => { e.currentTarget.style.background = '#ede9fe'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = '#fdf4ff'; }}>
                                <Download size={14} /> Download Template CSV
                            </button>

                            <div
                                style={{
                                    border: `2px dashed ${dragActive ? '#8b5cf6' : file ? '#22c55e' : '#c4b5fd'}`,
                                    borderRadius: 16, padding: '36px 24px', textAlign: 'center',
                                    position: 'relative', cursor: 'pointer', transition: 'all 0.25s',
                                    background: dragActive ? 'rgba(139,92,246,0.04)' : file ? 'rgba(34,197,94,0.04)' : 'rgba(139,92,246,0.02)',
                                    marginBottom: 16,
                                }}
                                onDragEnter={handleDrag} onDragLeave={handleDrag}
                                onDragOver={handleDrag} onDrop={handleDrop}
                            >
                                <input type="file" accept=".csv" onChange={e => { setFile(e.target.files[0]); setBulkStatus('idle'); setBulkResults(null); }}
                                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
                                {file ? (
                                    <div>
                                        <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f0fdf4', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <FileText size={26} style={{ color: '#22c55e' }} />
                                        </div>
                                        <p style={{ fontWeight: 800, color: '#166534', margin: 0 }}>{file.name}</p>
                                        <p style={{ fontSize: 12, color: '#4ade80', margin: '4px 0 0' }}>{(file.size / 1024).toFixed(1)} KB · Click to change</p>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#ede9fe', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Upload size={26} style={{ color: '#8b5cf6' }} />
                                        </div>
                                        <p style={{ fontWeight: 800, color: '#334155', margin: 0 }}>Click or Drag CSV File</p>
                                        <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0' }}>CSV files only · email, name columns</p>
                                    </div>
                                )}
                            </div>

                            {bulkStatus === 'error' && bulkResults?.error && (
                                <div style={{ padding: '12px 16px', borderRadius: 12, marginBottom: 14, fontSize: 13, fontWeight: 600, background: '#fff1f2', border: '1px solid #fecdd3', color: '#9f1239', display: 'flex', gap: 8 }}>
                                    <AlertCircle size={15} /> {bulkResults.error}
                                </div>
                            )}

                            <button onClick={handleBulkUpload} disabled={!file || bulkStatus === 'loading'} style={{
                                width: '100%', padding: '15px 0', borderRadius: 14, border: 'none',
                                cursor: (!file || bulkStatus === 'loading') ? 'not-allowed' : 'pointer',
                                background: (!file || bulkStatus === 'loading') ? '#f1f5f9' : 'linear-gradient(135deg,#8b5cf6,#a855f7)',
                                color: (!file || bulkStatus === 'loading') ? '#94a3b8' : '#fff',
                                fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                                boxShadow: (!file || bulkStatus === 'loading') ? 'none' : '0 6px 24px rgba(139,92,246,0.35)',
                                transition: 'all 0.2s', fontFamily: 'Inter, sans-serif',
                            }}>
                                {bulkStatus === 'loading' ? <><RefreshCw size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> Processing…</> : <><Users size={17} /> Upload & Invite Faculty</>}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {showSuccessModal && bulkResults && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(15,14,26,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                    <div className="admin-card-enter" style={{ background: '#fff', borderRadius: 24, overflow: 'hidden', width: '100%', maxWidth: 380, boxShadow: '0 40px 80px rgba(0,0,0,0.3)' }}>
                        <div style={{ padding: '24px 28px', borderBottom: '1px solid #f1f5f9', background: 'linear-gradient(135deg,#ede9fe,#fdf4ff)', display: 'flex', alignItems: 'center', gap: 14 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#c4b5fd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <CheckCircle size={22} style={{ color: '#5b21b6' }} />
                            </div>
                            <div>
                                <h3 style={{ fontWeight: 900, color: '#5b21b6', margin: 0 }}>Import Complete!</h3>
                                <p style={{ fontSize: 13, color: '#7c3aed', margin: 0 }}>{(bulkResults.success || 0) + (bulkResults.failed || 0)} records processed</p>
                            </div>
                            <button onClick={() => setShowSuccessModal(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}>
                                <X size={18} style={{ color: '#94a3b8' }} />
                            </button>
                        </div>
                        <div style={{ padding: '24px 28px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                                <div style={{ padding: 16, background: '#f0fdf4', borderRadius: 12, textAlign: 'center', border: '1px solid #bbf7d0' }}>
                                    <p style={{ fontSize: 28, fontWeight: 900, color: '#166534', margin: 0 }}>{bulkResults.success || 0}</p>
                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#4ade80', margin: '4px 0 0', textTransform: 'uppercase' }}>Success</p>
                                </div>
                                <div style={{ padding: 16, background: '#fff1f2', borderRadius: 12, textAlign: 'center', border: '1px solid #fecdd3' }}>
                                    <p style={{ fontSize: 28, fontWeight: 900, color: '#9f1239', margin: 0 }}>{bulkResults.failed || 0}</p>
                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#fca5a5', margin: '4px 0 0', textTransform: 'uppercase' }}>Failed</p>
                                </div>
                            </div>
                            <button onClick={() => setShowSuccessModal(false)} style={{ width: '100%', padding: '13px 0', borderRadius: 12, border: 'none', background: '#0f172a', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>Done</button>
                        </div>
                    </div>
                </div>
            )}
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}

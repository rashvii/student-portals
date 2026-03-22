import React, { useState } from 'react';
import {
    Upload, FileText, CheckCircle, AlertCircle,
    RefreshCw, Mail, Download, UserPlus, Users, Info, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const apiBase = `http://${window.location.hostname}:8000`;

function TabBtn({ active, onClick, icon: Icon, label }) {
    return (
        <button onClick={onClick} style={{
            flex: 1, padding: "16px 12px",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            border: "none", cursor: "pointer",
            background: active ? "#fff" : "transparent",
            color: active ? "#6366f1" : "#94a3b8",
            fontWeight: 700, fontSize: 14,
            borderRadius: 10, margin: 4,
            boxShadow: active ? "0 2px 8px rgba(99,102,241,0.12)" : "none",
            transition: "all 0.22s ease",
            fontFamily: "Inter, sans-serif",
        }}>
            <Icon size={16} style={{ color: active ? "#6366f1" : "#94a3b8" }} />
            {label}
        </button>
    );
}

function InputField({ label, type = "text", value, onChange, placeholder, required }) {
    const [focused, setFocused] = useState(false);
    return (
        <div style={{ position: "relative", marginBottom: 2 }}>
            <label style={{
                display: "block", fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 6,
                fontFamily: "Inter, sans-serif",
            }}>
                {label} {required && <span style={{ color: "#f43f5e" }}>*</span>}
            </label>
            <input
                type={type} value={value} onChange={onChange} placeholder={placeholder} required={required}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                style={{
                    width: "100%", padding: "13px 16px",
                    border: `1.5px solid ${focused ? "#6366f1" : "#e2e8f0"}`,
                    borderRadius: 12, outline: "none",
                    fontSize: 14, fontWeight: 500, color: "#0f172a",
                    background: focused ? "#fafafe" : "#fff",
                    boxShadow: focused ? "0 0 0 4px rgba(99,102,241,0.1)" : "none",
                    transition: "all 0.2s",
                    fontFamily: "Inter, sans-serif",
                    boxSizing: "border-box",
                }}
            />
        </div>
    );
}

export default function AdminInviteStudents() {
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
        setSingleStatus('loading');
        setSingleMessage('');
        try {
            const res = await fetch(`${apiBase}/api/invitations/send/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Token ${user?.token}` },
                body: JSON.stringify({ name: singleName, email: singleEmail, frontend_url: window.location.origin }),
            });
            const data = await res.json();
            if (res.ok) {
                setSingleStatus('success');
                setSingleMessage(`Invitation sent to ${data.email}`);
                setSingleName(''); setSingleEmail('');
            } else {
                setSingleStatus('error');
                setSingleMessage(data.error || 'Failed to send invitation');
            }
        } catch { setSingleStatus('error'); setSingleMessage('Network error. Please try again.'); }
    };

    const handleDrag = (e) => {
        e.preventDefault(); e.stopPropagation();
        setDragActive(e.type === 'dragenter' || e.type === 'dragover');
    };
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
        fd.append('file', file); fd.append('frontend_url', window.location.origin);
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
        a.href = encodeURI('data:text/csv;charset=utf-8,email,name\nstudent1@example.com,Student One');
        a.download = 'bulk_invite_template.csv';
        document.body.appendChild(a); a.click(); a.remove();
    };

    return (
        <div style={{ maxWidth: 860, margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>
            {/* Header */}
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.5px' }}>Invite Students</h1>
                <p style={{ fontSize: 14, color: '#64748b', margin: '4px 0 0', fontWeight: 500 }}>
                    Send secure registration links to new students
                </p>
            </div>

            {/* Card */}
            <div className="admin-glass-card" style={{ overflow: 'hidden' }}>
                {/* Tabs */}
                <div style={{ display: 'flex', background: 'rgba(248,250,252,0.8)', padding: 4, borderBottom: '1px solid #f1f5f9' }}>
                    <TabBtn active={activeTab === 'single'} onClick={() => setActiveTab('single')} icon={UserPlus} label="Single Invite" />
                    <TabBtn active={activeTab === 'bulk'} onClick={() => setActiveTab('bulk')} icon={Users} label="Bulk Import" />
                </div>

                <div style={{ padding: '36px 40px' }}>
                    {activeTab === 'single' ? (
                        <div style={{ maxWidth: 440, margin: '0 auto' }}>
                            {/* Icon */}
                            <div style={{ textAlign: 'center', marginBottom: 28 }}>
                                <div style={{
                                    width: 64, height: 64, borderRadius: 18, margin: '0 auto 12px',
                                    background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    boxShadow: '0 8px 24px rgba(99,102,241,0.3)',
                                }}>
                                    <Mail size={28} style={{ color: '#fff' }} />
                                </div>
                                <h2 style={{ fontWeight: 900, fontSize: 18, color: '#0f172a', margin: 0 }}>Send Individual Invitation</h2>
                                <p style={{ fontSize: 13, color: '#94a3b8', margin: '6px 0 0' }}>Enter details to email a secure registration link</p>
                            </div>

                            <form onSubmit={handleSingleInvite} style={{
                                background: '#f8fafc', padding: '24px', borderRadius: 16,
                                border: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: 16,
                            }}>
                                <InputField label="Full Name" value={singleName} onChange={e => setSingleName(e.target.value)} placeholder="e.g. Rahul Sharma" />
                                <InputField label="Email Address" type="email" required value={singleEmail} onChange={e => setSingleEmail(e.target.value)} placeholder="student@example.com" />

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

                                <button type="submit" disabled={singleStatus === 'loading'} className="admin-btn-primary"
                                    style={{ width: '100%', justifyContent: 'center', padding: '14px 0', fontSize: 15, borderRadius: 12, opacity: singleStatus === 'loading' ? 0.7 : 1 }}>
                                    {singleStatus === 'loading' ? (
                                        <><RefreshCw size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> Sending…</>
                                    ) : (<><Mail size={17} /> Send Invitation</>)}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <div style={{ maxWidth: 660, margin: '0 auto' }}>
                            <div style={{ textAlign: 'center', marginBottom: 28 }}>
                                <div style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    padding: '4px 12px', borderRadius: 99,
                                    background: '#eef2ff', border: '1px solid #c7d2fe', marginBottom: 10,
                                }}>
                                    <Info size={12} style={{ color: '#6366f1' }} />
                                    <span style={{ fontSize: 12, fontWeight: 700, color: '#4338ca' }}>Batch Processing</span>
                                </div>
                                <h2 style={{ fontWeight: 900, fontSize: 18, color: '#0f172a', margin: 0 }}>Bulk Import via CSV</h2>
                                <p style={{ fontSize: 13, color: '#94a3b8', margin: '6px 0 0' }}>Invite hundreds of students by uploading a CSV</p>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20, marginBottom: 20 }}>
                                {/* Step 1 */}
                                <div style={{ background: '#f8fafc', padding: 20, borderRadius: 16, border: '1px solid #f1f5f9' }}>
                                    <div style={{
                                        width: 32, height: 32, borderRadius: 8, background: '#eef2ff',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontWeight: 900, fontSize: 14, color: '#6366f1', marginBottom: 10,
                                    }}>1</div>
                                    <h4 style={{ fontWeight: 800, color: '#0f172a', margin: '0 0 6px', fontSize: 14 }}>Get Template</h4>
                                    <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 14px' }}>Download the required CSV format</p>
                                    <button onClick={downloadTemplate} style={{
                                        width: '100%', padding: '9px 0', borderRadius: 10,
                                        border: '1.5px solid #e2e8f0', background: '#fff',
                                        fontWeight: 700, fontSize: 12, color: '#475569', cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                                        transition: 'all 0.2s',
                                    }}
                                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#c7d2fe'; e.currentTarget.style.color = '#6366f1'; }}
                                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                                        <Download size={13} /> Download CSV
                                    </button>
                                    <div style={{ marginTop: 14 }}>
                                        <p style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px' }}>Columns</p>
                                        {['email (unique)', 'name (optional)'].map(c => (
                                            <div key={c} style={{ fontSize: 12, color: '#475569', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                                <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#6366f1', flexShrink: 0 }} />
                                                <code style={{ background: '#f1f5f9', padding: '1px 6px', borderRadius: 4 }}>{c}</code>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Drop Zone */}
                                <div
                                    style={{
                                        border: `2px dashed ${dragActive ? '#6366f1' : file ? '#22c55e' : '#c7d2fe'}`,
                                        borderRadius: 16, padding: '32px 24px', textAlign: 'center',
                                        position: 'relative', cursor: 'pointer', transition: 'all 0.25s',
                                        background: dragActive ? 'rgba(99,102,241,0.04)' : file ? 'rgba(34,197,94,0.04)' : 'rgba(99,102,241,0.02)',
                                    }}
                                    onDragEnter={handleDrag} onDragLeave={handleDrag}
                                    onDragOver={handleDrag} onDrop={handleDrop}
                                >
                                    <input type="file" accept=".csv" onChange={e => { setFile(e.target.files[0]); setBulkStatus('idle'); setBulkResults(null); }}
                                        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
                                    {file ? (
                                        <div style={{ animation: 'fadeSlideUp 0.3s ease' }}>
                                            <div style={{
                                                width: 56, height: 56, borderRadius: '50%',
                                                background: '#f0fdf4', margin: '0 auto 12px',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                <FileText size={26} style={{ color: '#22c55e' }} />
                                            </div>
                                            <p style={{ fontWeight: 800, color: '#166534', margin: 0 }}>{file.name}</p>
                                            <p style={{ fontSize: 12, color: '#4ade80', margin: '4px 0 0' }}>
                                                {(file.size / 1024).toFixed(1)} KB · Click to change
                                            </p>
                                        </div>
                                    ) : (
                                        <div>
                                            <div style={{
                                                width: 56, height: 56, borderRadius: '50%',
                                                background: '#eef2ff', margin: '0 auto 12px',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                <Upload size={26} style={{ color: '#6366f1' }} />
                                            </div>
                                            <p style={{ fontWeight: 800, color: '#334155', margin: 0 }}>Click or Drag to Upload</p>
                                            <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0' }}>CSV files only</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {bulkStatus === 'error' && bulkResults?.error && (
                                <div style={{
                                    padding: '12px 16px', borderRadius: 12, marginBottom: 16, fontSize: 13, fontWeight: 600,
                                    background: '#fff1f2', border: '1px solid #fecdd3', color: '#9f1239',
                                    display: 'flex', alignItems: 'center', gap: 8,
                                }}>
                                    <AlertCircle size={15} /> {bulkResults.error}
                                </div>
                            )}

                            <button onClick={handleBulkUpload} disabled={!file || bulkStatus === 'loading'} style={{
                                width: '100%', padding: '15px 0', borderRadius: 14,
                                border: 'none', cursor: (!file || bulkStatus === 'loading') ? 'not-allowed' : 'pointer',
                                background: (!file || bulkStatus === 'loading')
                                    ? '#f1f5f9'
                                    : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                                color: (!file || bulkStatus === 'loading') ? '#94a3b8' : '#fff',
                                fontWeight: 800, fontSize: 15,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                                boxShadow: (!file || bulkStatus === 'loading') ? 'none' : '0 6px 24px rgba(99,102,241,0.35)',
                                transition: 'all 0.2s',
                                fontFamily: 'Inter, sans-serif',
                            }}>
                                {bulkStatus === 'loading' ? (
                                    <><RefreshCw size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> Processing…</>
                                ) : (<><Users size={17} /> Start Bulk Import</>)}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Success Modal */}
            {showSuccessModal && bulkResults && (
                <div style={{
                    position: 'fixed', inset: 0, zIndex: 50,
                    background: 'rgba(15,14,26,0.75)', backdropFilter: 'blur(8px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
                }}>
                    <div className="admin-card-enter" style={{
                        background: '#fff', borderRadius: 24, overflow: 'hidden',
                        width: '100%', maxWidth: 400, boxShadow: '0 40px 80px rgba(0,0,0,0.3)',
                    }}>
                        <div style={{
                            padding: '24px 28px', borderBottom: '1px solid #f1f5f9',
                            background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)',
                            display: 'flex', alignItems: 'center', gap: 14,
                        }}>
                            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <CheckCircle size={22} style={{ color: '#166534' }} />
                            </div>
                            <div>
                                <h3 style={{ fontWeight: 900, color: '#166534', margin: 0 }}>Import Completed!</h3>
                                <p style={{ fontSize: 13, color: '#4ade80', margin: 0 }}>
                                    {(bulkResults.success || 0) + (bulkResults.failed || 0)} records processed
                                </p>
                            </div>
                            <button onClick={() => setShowSuccessModal(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}>
                                <X size={18} style={{ color: '#94a3b8' }} />
                            </button>
                        </div>
                        <div style={{ padding: '24px 28px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                                <div style={{ padding: '16px', background: '#f0fdf4', borderRadius: 12, textAlign: 'center', border: '1px solid #bbf7d0' }}>
                                    <p style={{ fontSize: 28, fontWeight: 900, color: '#166534', margin: 0 }}>{bulkResults.success || 0}</p>
                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#4ade80', margin: '4px 0 0', textTransform: 'uppercase' }}>Success</p>
                                </div>
                                <div style={{ padding: '16px', background: '#fff1f2', borderRadius: 12, textAlign: 'center', border: '1px solid #fecdd3' }}>
                                    <p style={{ fontSize: 28, fontWeight: 900, color: '#9f1239', margin: 0 }}>{bulkResults.failed || 0}</p>
                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#fca5a5', margin: '4px 0 0', textTransform: 'uppercase' }}>Failed</p>
                                </div>
                            </div>
                            <button onClick={() => setShowSuccessModal(false)} style={{
                                width: '100%', padding: '13px 0', borderRadius: 12,
                                border: 'none', background: '#0f172a', color: '#fff',
                                fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                            }}>Close & Continue</button>
                        </div>
                    </div>
                </div>
            )}
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}

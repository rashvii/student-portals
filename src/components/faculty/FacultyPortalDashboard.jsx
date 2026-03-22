import React, { useState, useEffect } from 'react';
import {
    LayoutDashboard, User, GraduationCap, BookOpen, Briefcase,
    FlaskConical, Users, FileUp, CheckCircle, AlertCircle,
    Search, Book, UserCheck, AlertTriangle, XCircle, Clock,
    Rocket, FileText, ChevronLeft, ChevronRight, ArrowLeft,
    ArrowRight, Save, LogOut, Download, Building2, Sparkles,
    RefreshCcw, Loader2, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './FacultyPortalTheme.css';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// Import Section Components
import PersonalDetails from './PersonalDetails';
import AcademicRecord from './AcademicRecord';
import Employment from './Employment';
import Publications from './Publications';
import Research from './Research';
import Referees from './Referees';
import Documents from './Documents';
import ReviewSubmit from './ReviewSubmit';
import TrackApplication from './TrackApplication';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const COUNTRY_DATA = [
    { code: '+91', name: 'India', pattern: /^\d{10}$/, length: 10, placeholder: '10-digit mobile' },
    { code: '+1', name: 'USA', pattern: /^\d{10}$/, length: 10, placeholder: '10-digit mobile' },
    { code: '+44', name: 'UK', pattern: /^\d{10}$/, length: 10, placeholder: '10-digit mobile' },
    { code: '+61', name: 'Australia', pattern: /^\d{9}$/, length: 9, placeholder: '9-digit mobile' },
    { code: '+971', name: 'UAE', pattern: /^\d{9}$/, length: 9, placeholder: '9-digit mobile' },
    { code: '+65', name: 'Singapore', pattern: /^\d{8}$/, length: 8, placeholder: '8-digit mobile' },
];

const steps = [
    "Personal Information", "Academic Qualifications", "Publications",
    "Employment History", "Research & Projects", "Referees", "Documents", "Final Review"
];

const stepIconComponents = [
    User, GraduationCap, BookOpen, Briefcase,
    FlaskConical, Users, FileUp, CheckCircle2
];

const stepFieldPrefixes = {
    "Personal Information": ['fullName', 'guardianName', 'email', 'mobile', 'gender', 'category', 'isDisabled', 'nationality', 'dob', 'maritalStatus', 'currentAddress', 'permanentAddress', 'idNumber', 'profilePhoto'],
    "Academic Qualifications": ['academics_', 'academic_', 'phdStatus', 'phdTitle', 'phdUniv', 'phdVivaDate'],
    "Publications": ['publications_', 'publication_all'],
    "Employment History": ['employment_', 'employment_all'],
    "Research & Projects": ['research_', 'specialization', 'researchInterests', 'teachingStatement', 'researchStatement', 'suitabilityStatement'],
    "Referees": ['referees_', 'referees_all'],
    "Documents": ['cv', 'tenthMarksheet', 'twelfthMarksheet', 'ugDegree', 'pgDegree', 'phdDegree', 'idProof', 'documents_all'],
    "Final Review": [],
};

const FacultyPortalDashboard = () => {
    const { user, logout } = useAuth();

    // Toast notification system
    const [toasts, setToasts] = useState([]);
    const showToast = React.useCallback((type, message, duration = 4000) => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, type, message }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
    }, []);

    const [isSaving, setIsSaving] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [lastSaved, setLastSaved] = useState(null);
    const [view, setView] = useState('dashboard'); // dashboard | form | track
    const [currentStep, setCurrentStep] = useState(0);
    const [applicationId, setApplicationId] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [loading, setLoading] = useState(true);
    const [corrections, setCorrections] = useState({});
    const [verification, setVerification] = useState({});
    const [errors, setErrors] = useState({});
    const [showValidation, setShowValidation] = useState(false);
    const [resubmitting, setResubmitting] = useState(false);
    const dataLoadedRef = React.useRef(false); // prevents initial fetch from overwriting user input

    const [formData, setFormData] = useState({
        fullName: '', guardianName: '', email: '', mobile: '', mobileCode: '+91', gender: '',
        category: '', isDisabled: '', nationality: '', dob: '', maritalStatus: '',
        currentAddress: '', permanentAddress: '', idNumber: '', phdTitle: '',
        phdUniv: '', phdVivaDate: '', phdStatus: '', specialization: '',
        researchInterests: '', teachingStatement: '', researchStatement: '', suitabilityStatement: '',
        profilePhoto: '', cv: '', tenthMarksheet: '', twelfthMarksheet: '', ugDegree: '', pgDegree: '', phdDegree: '',
        needsReferees: '', hasNoEmployment: '', hasNoPublications: '',
        status: '', applicant_remark: ''
    });
    const [academics, setAcademics] = useState([{ degree: '', univ: '', yearOfPassing: '', result: '' }]);
    const [publications, setPublications] = useState([{ title: '', journal: '', year: '', impact: '' }]);
    const [employment, setEmployment] = useState([{ org: '', post: '', from: '', to: '' }]);
    const [research, setResearch] = useState([{ title: '', agency: '', period: '', amount: '', status: '' }]);
    const [referees, setReferees] = useState([{ name: '', designation: '', org: '', email: '', phone: '', phoneCode: '+91' }]);

    const authHeaders = { Authorization: `Token ${user?.token}`, 'Content-Type': 'application/json' };

    // ─── Fetch Application Data ────────────────────────────────────────────────
    const fetchApplication = async () => {
        if (!user?.token) return;
        try {
            const res = await fetch(`${API_BASE_URL}/api/faculty-profiles/my_profile/`, { headers: authHeaders });
            if (res.status === 404) {
                setFormData(prev => ({ ...prev, email: user.email, fullName: user.full_name || '' }));
                setLoading(false);
                dataLoadedRef.current = true;
                return;
            }
            if (!res.ok) throw new Error('Failed to fetch');
            const data = await res.json();

            setApplicationId(data.id);
            setIsSubmitted(data.is_submitted || false);
            setVerification(data.verification_status || {});

            // Only overwrite form data ONCE on initial load.
            // After that, only update status fields so we don't overwrite what the user is typing.
            if (!dataLoadedRef.current) {
                dataLoadedRef.current = true;
                setFormData(prev => ({
                    ...prev,
                    ...(data.form_data || {}),
                    email: data.email || user.email,
                    fullName: data.full_name || user.full_name || '',
                    status: data.status,
                    applicant_remark: data.applicant_remark,
                }));
                if (data.academics?.length) setAcademics(data.academics);
                if (data.publications?.length) setPublications(data.publications);
                if (data.employment?.length) setEmployment(data.employment);
                if (data.research?.length) setResearch(data.research);
                if (data.referees?.length) setReferees(data.referees);
            } else {
                // Subsequent calls: only update status-related fields
                setFormData(prev => ({
                    ...prev,
                    status: data.status,
                    applicant_remark: data.applicant_remark,
                }));
            }

            // Build corrections map directly from verification_status
            const verificationsFlat = {};
            const corrMap = {};

            if (data.verification_status) {
                Object.values(data.verification_status).forEach(sectionFields => {
                    Object.entries(sectionFields || {}).forEach(([fieldName, fieldData]) => {
                        verificationsFlat[fieldName] = fieldData;
                        if (data.status === 'need_correction' && fieldData.status === 'rejected') {
                            corrMap[fieldName] = fieldData.remark;
                        }
                    });
                });
            }

            // Fallback: If the backend still exposes `corrections` array directly on the profile
            if (data.status === 'need_correction' && data.corrections && Array.isArray(data.corrections)) {
                data.corrections.forEach(c => {
                    corrMap[c.field_name] = c.admin_remark;
                });
            }

            // Fallback 2: Fetch explicitly from /corrections/ endpoint if map is still empty
            if (data.status === 'need_correction' && Object.keys(corrMap).length === 0 && data.id) {
                try {
                    const corrRes = await fetch(`${API_BASE_URL}/api/faculty-profiles/${data.id}/corrections/`, { headers: authHeaders });
                    if (corrRes.ok) {
                        const corrData = await corrRes.json();
                        (corrData.corrections || []).forEach(c => { corrMap[c.field_name] = c.admin_remark; });
                    }
                } catch { /* ignore */ }
            }

            setVerification(verificationsFlat);
            setCorrections(corrMap);

        } catch (err) {
            console.error('FacultyPortal fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { if (user?.token) fetchApplication(); }, [user?.token]);

    // Only poll for status updates when NOT on the form view (avoids overwriting form data user is typing)
    useEffect(() => {
        if (!user?.token) return;
        if (view === 'form') return; // do NOT poll while editing
        const interval = setInterval(() => {
            // Only refresh status fields — do NOT overwrite form data
            fetch(`${API_BASE_URL}/api/faculty-profiles/my_profile/`, { headers: authHeaders })
                .then(r => r.ok ? r.json() : null)
                .then(data => {
                    if (!data) return;
                    setFormData(prev => ({
                        ...prev,
                        status: data.status,
                        applicant_remark: data.applicant_remark
                    }));

                    const verificationsFlat = {};
                    const corrMap = {};
                    if (data.verification_status) {
                        Object.values(data.verification_status).forEach(sectionFields => {
                            Object.entries(sectionFields || {}).forEach(([fieldName, fieldData]) => {
                                verificationsFlat[fieldName] = fieldData;
                                if (data.status === 'need_correction' && fieldData.status === 'rejected') {
                                    corrMap[fieldName] = fieldData.remark;
                                }
                            });
                        });
                    }

                    // Fallback: If the backend still exposes `corrections` array directly on the profile
                    if (data.status === 'need_correction' && data.corrections && Array.isArray(data.corrections)) {
                        data.corrections.forEach(c => {
                            corrMap[c.field_name] = c.admin_remark;
                        });
                    }

                    // Fallback 2: Fetch explicitly from /corrections/ endpoint if map is still empty
                    if (data.status === 'need_correction' && Object.keys(corrMap).length === 0 && data.id) {
                        fetch(`${API_BASE_URL}/api/faculty-profiles/${data.id}/corrections/`, { headers: authHeaders })
                            .then(r => r.ok ? r.json() : null)
                            .then(corrData => {
                                if (corrData) {
                                    (corrData.corrections || []).forEach(c => { corrMap[c.field_name] = c.admin_remark; });
                                    setCorrections({ ...corrMap });
                                }
                            })
                            .catch(() => { });
                    }

                    setVerification(verificationsFlat);
                    setCorrections(corrMap);
                })
                .catch(() => { });
        }, 15000);
        return () => clearInterval(interval);
    }, [user?.token, view]);


    // ─── Handlers ──────────────────────────────────────────────────────────────
    const handleInput = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const getBase64FromUrl = (url) => new Promise((resolve, reject) => {
        const img = new window.Image();
        img.crossOrigin = 'use-credentials';
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
            canvas.getContext('2d').drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/jpeg', 0.92));
        };
        img.onerror = () => {
            fetch(url, { headers: authHeaders }).then(r => r.blob()).then(blob => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            }).catch(reject);
        };
        img.src = url;
    });

    const syncWithDB = async (final = false, silent = false) => {
        if (!user?.token) return false;
        if (final) setIsSubmitting(true);
        else setIsSaving(true);
        if (!silent) setShowValidation(true);

        const payload = {
            full_name: formData.fullName || user?.full_name || '',
            mobile: formData.mobile || '',
            form_data: formData,
            academics,
            publications,
            research,
            employment,
            referees,
            is_submitted: final ? true : isSubmitted,
            status: final ? 'submitted' : (formData.status || 'draft'),
        };

        try {
            const res = await fetch(`${API_BASE_URL}/api/faculty-profiles/my_profile/`, {
                method: 'PUT',
                headers: authHeaders,
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                const errMsg = errData?.detail || errData?.status?.[0] || JSON.stringify(errData);
                showToast('error', `Save failed: ${errMsg}`);
                return false;
            }

            const data = await res.json();
            if (!applicationId && data.id) setApplicationId(data.id);

            if (final) {
                setIsSubmitted(true);
                setFormData(prev => ({ ...prev, status: 'submitted' }));
                showToast('success', '🎉 Application submitted successfully! You will hear from us soon.');
                // Auto-navigate to track view after 2 seconds
                setTimeout(() => setView('track'), 2000);
            } else if (!silent) {
                setLastSaved(new Date());
                showToast('success', '✅ Progress saved!');
            } else {
                setLastSaved(new Date());
            }
            return true;
        } catch (err) {
            console.error('syncWithDB error:', err);
            if (!silent) showToast('error', '❌ No connection. Progress not saved — check your network.');
            return false;
        } finally {
            setIsSaving(false);
            setIsSubmitting(false);
        }
    };

    // Auto-save every 45s while editing the form (silent — no toast interruption)
    // MUST be defined after syncWithDB to avoid TDZ ReferenceError
    const syncRef = React.useRef(syncWithDB);
    syncRef.current = syncWithDB; // always keep ref pointing to latest version
    useEffect(() => {
        if (view !== 'form' || isSubmitted) return;
        const autoSave = setInterval(() => {
            if (!isSaving && !isSubmitting) syncRef.current(false, true);
        }, 45000);
        return () => clearInterval(autoSave);
    }, [view, isSubmitted, isSaving, isSubmitting]);

    const handleFileUpload = async (name, file) => {
        if (!user?.token) return null;
        showToast('info', `⏳ Uploading ${file.name}...`, 8000);
        const uploadData = new FormData();
        uploadData.append('document', file);
        try {
            const res = await fetch(`${API_BASE_URL}/api/faculty-profiles/upload-doc/`, {
                method: 'POST',
                headers: { Authorization: `Token ${user.token}` },
                body: uploadData
            });
            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                showToast('error', `Upload failed: ${errData?.error || 'Please try again'}`);
                return null;
            }
            const data = await res.json();
            const fileUrl = data.location || data.url || data.file_url || '';
            setFormData(prev => ({ ...prev, [name]: fileUrl }));
            showToast('success', `✅ ${file.name} uploaded successfully!`);
            return fileUrl;
        } catch (err) {
            console.error('Upload error:', err);
            showToast('error', `Upload failed for ${file.name}. Please try again.`);
            return null;
        }
    };

    const handleResubmit = async () => {
        if (!window.confirm("Are you sure you want to resubmit your corrections?")) return;
        setResubmitting(true);
        try {
            await syncWithDB(false);
            const correctedFields = {};
            Object.keys(corrections).forEach(fieldKey => {
                if (fieldKey.includes('_')) {
                    const parts = fieldKey.split('_');
                    const root = parts[0];
                    const index = parseInt(parts[1]);
                    const subKey = parts.slice(2).join('_');
                    const dataMap = { academics, employment, publications, research, referees };
                    if (dataMap[root]?.[index]) correctedFields[fieldKey] = dataMap[root][index][subKey];
                } else if (formData[fieldKey] !== undefined) {
                    correctedFields[fieldKey] = formData[fieldKey];
                }
            });
            const res = await fetch(`${API_BASE_URL}/api/faculty-profiles/${applicationId}/resubmit/`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ correction_data: correctedFields })
            });
            if (!res.ok) throw new Error('Resubmit failed');
            alert("Corrections Submitted Successfully!");
            setView('track');
            fetchApplication();
        } catch {
            alert("Failed to resubmit. Please try again.");
        } finally {
            setResubmitting(false);
        }
    };

    // ─── Step Validation (with specific error messages) ──────────────────────
    const getStepErrors = (stepName) => {
        const missing = [];
        switch (stepName) {
            case "Personal Information":
                if (!formData.fullName) missing.push('Full Name');
                if (!formData.guardianName) missing.push('Guardian Name');
                if (!formData.mobile) missing.push('Mobile Number');
                if (!formData.dob) missing.push('Date of Birth');
                if (!formData.gender) missing.push('Gender');
                if (!formData.maritalStatus) missing.push('Marital Status');
                if (!formData.nationality) missing.push('Nationality');
                if (!formData.category) missing.push('Category');
                if (!formData.isDisabled) missing.push('Disability Status');
                if (!formData.idNumber) missing.push('ID/Aadhaar Number');
                if (!formData.currentAddress) missing.push('Current Address');
                if (!formData.permanentAddress) missing.push('Permanent Address');
                if (!formData.profilePhoto) missing.push('Profile Photo');
                break;
            case "Academic Qualifications":
                if (!formData.phdStatus) missing.push('PhD Status');
                if (formData.phdStatus === 'Awarded' && !formData.phdTitle) missing.push('PhD Thesis Title');
                if (formData.phdStatus === 'Awarded' && !formData.phdUniv) missing.push('PhD University');
                if (formData.phdStatus === 'Awarded' && !formData.phdVivaDate) missing.push('PhD Viva Date');
                if (!academics?.length || !academics[0]?.degree) missing.push('At least one academic qualification');
                break;
            case "Employment History":
                if (formData.hasNoEmployment !== 'Yes' && (!employment?.length || !employment[0]?.org || !employment[0]?.post))
                    missing.push('At least one employment record (or check "No employment history")');
                break;
            case "Publications":
                if (formData.hasNoPublications !== 'Yes' && (!publications?.length || !publications[0]?.title || !publications[0]?.journal))
                    missing.push('At least one publication (or check "No publications")');
                break;
            case "Research & Projects":
                if (!formData.specialization) missing.push('Specialization');
                if (!formData.researchInterests) missing.push('Research Interests');
                if (!formData.teachingStatement) missing.push('Teaching Statement');
                if (!formData.researchStatement) missing.push('Research Statement');
                if (!formData.suitabilityStatement) missing.push('Suitability Statement');
                break;
            case "Referees":
                if (formData.needsReferees !== 'No' && (!referees?.length || !referees[0]?.name || !referees[0]?.email))
                    missing.push('At least one referee (or select "No referees")');
                break;
            case "Documents":
                if (!formData.profilePhoto) missing.push('Profile Photo');
                if (!formData.cv) missing.push('CV / Resume (PDF)');
                if (!formData.tenthMarksheet) missing.push('10th Marksheet');
                if (!formData.twelfthMarksheet) missing.push('12th Marksheet');
                if (!formData.ugDegree) missing.push('UG Degree Certificate');
                if (!formData.pgDegree) missing.push('PG Degree Certificate');
                if (!formData.idProof) missing.push('ID Proof');
                break;
            default: break;
        }
        return missing;
    };

    const canGoToStep = (targetIdx) => {
        // Always allow going backward
        if (targetIdx <= currentStep) return true;
        // Allow going forward only if all steps up to targetIdx-1 are complete
        for (let i = 0; i < targetIdx && i < steps.length - 1; i++) {
            if (!isSectionComplete(steps[i])) return false;
        }
        return true;
    };

    const handleNextStep = async () => {
        const stepName = steps[currentStep];
        if (currentStep < steps.length - 1) {
            const missing = getStepErrors(stepName);
            if (missing.length > 0) {
                setShowValidation(true);
                showToast('error', `⚠️ Please fill in: ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? ` (+${missing.length - 3} more)` : ''}`, 6000);
                return;
            }
        }
        const ok = await syncWithDB(false);
        if (ok) setCurrentStep(prev => prev + 1);
    };

    // ─── Validation ────────────────────────────────────────────────────────────
    const isSectionComplete = (stepName) => {
        switch (stepName) {
            case "Personal Information":
                return ['fullName', 'guardianName', 'mobile', 'dob', 'gender', 'maritalStatus', 'nationality', 'category', 'isDisabled', 'idNumber', 'currentAddress', 'permanentAddress', 'profilePhoto'].every(f => !!formData[f]);
            case "Academic Qualifications":
                if (!formData.phdStatus) return false;
                if (formData.phdStatus === 'Awarded' && (!formData.phdTitle || !formData.phdUniv || !formData.phdVivaDate)) return false;
                return academics?.length > 0 && !!academics[0].degree;
            case "Employment History":
                if (formData.hasNoEmployment === 'Yes') return true;
                return employment?.length > 0 && !!employment[0].org && !!employment[0].post;
            case "Publications":
                if (formData.hasNoPublications === 'Yes') return true;
                return publications?.length > 0 && !!publications[0].title && !!publications[0].journal;
            case "Research & Projects":
                return ['specialization', 'researchInterests', 'teachingStatement', 'researchStatement', 'suitabilityStatement'].every(f => !!formData[f]);
            case "Referees":
                if (formData.needsReferees === 'No') return true;
                return referees?.length > 0 && !!referees[0].name && !!referees[0].email;
            case "Documents":
                return ['profilePhoto', 'cv', 'tenthMarksheet', 'twelfthMarksheet', 'ugDegree', 'pgDegree', 'idProof'].every(f => !!formData[f]);
            default: return false;
        }
    };

    const completedStepsCount = steps.filter((s, i) => i < steps.length - 1 && isSectionComplete(s)).length;
    const completionPercent = isSubmitted ? 100 : Math.round((completedStepsCount / (steps.length - 1)) * 100);
    const stepCompletionStatuses = steps.map(isSectionComplete);

    // ─── PDF Download ──────────────────────────────────────────────────────────
    const downloadPDF = async () => {
        const doc = new jsPDF("p", "mm", "a4");
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = 20;

        const addSection = (title) => {
            doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(40, 44, 52);
            doc.text(title, 15, y); y += 2;
            doc.setDrawColor(200, 200, 200); doc.line(15, y, pageWidth - 15, y); y += 8;
        };

        doc.setFont("helvetica", "bold"); doc.setFontSize(16);
        doc.text("FACULTY RECRUITMENT APPLICATION FORM – 2026", pageWidth / 2, y, { align: "center" });
        y += 14;

        if (formData.profilePhoto) {
            try { const b64 = await getBase64FromUrl(formData.profilePhoto); doc.addImage(b64, 'JPEG', pageWidth - 50, 10, 35, 42); } catch { }
        }

        addSection("1. PERSONAL INFORMATION");
        autoTable(doc, {
            startY: y, theme: 'plain', styles: { fontSize: 9 },
            body: [
                ["Full Name", formData.fullName || '-', "Gender", formData.gender || '-'],
                ["Date of Birth", formData.dob || '-', "Category", formData.category || '-'],
                ["Mobile", (formData.mobileCode || '') + ' ' + (formData.mobile || '-'), "Email", formData.email || '-'],
                ["Nationality", formData.nationality || '-', "Marital Status", formData.maritalStatus || '-'],
                ["Address", formData.permanentAddress || '-', "", ""]
            ],
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 35 }, 1: { cellWidth: 55 }, 2: { fontStyle: 'bold', cellWidth: 35 }, 3: { cellWidth: 55 } },
            margin: { left: 15, right: 45 }
        });
        y = doc.lastAutoTable.finalY + 12;

        addSection("2. ACADEMIC QUALIFICATIONS");
        autoTable(doc, {
            startY: y, theme: 'grid', styles: { fontSize: 9 },
            head: [["Degree", "University/Board", "Year", "Result/CGPA"]],
            body: academics.map(a => [a.degree || '-', a.univ || '-', a.yearOfPassing || '-', a.result || '-']),
            headStyles: { fillColor: [240, 240, 240], textColor: 0, fontStyle: 'bold' }
        });
        y = doc.lastAutoTable.finalY + 12;

        if (y > pageHeight - 40) { doc.addPage(); y = 20; }
        addSection("3. EMPLOYMENT HISTORY");
        autoTable(doc, {
            startY: y, theme: 'grid', styles: { fontSize: 9 },
            head: [["Organization", "Designation", "From", "To"]],
            body: employment.map(e => [e.org || '-', e.post || '-', e.from || '-', e.to || '-']),
            headStyles: { fillColor: [240, 240, 240], textColor: 0, fontStyle: 'bold' }
        });
        y = doc.lastAutoTable.finalY + 12;

        if (y > pageHeight - 40) { doc.addPage(); y = 20; }
        addSection("4. PUBLICATIONS");
        autoTable(doc, {
            startY: y, theme: 'grid', styles: { fontSize: 9 },
            head: [["Title", "Journal/Conference", "Year", "Impact"]],
            body: publications.map(p => [p.title || '-', p.journal || '-', p.year || '-', p.impact || '-']),
            headStyles: { fillColor: [240, 240, 240], textColor: 0, fontStyle: 'bold' }
        });
        y = doc.lastAutoTable.finalY + 12;

        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i); doc.setFontSize(8); doc.setTextColor(150);
            doc.text(`Generated: ${new Date().toLocaleString()} | Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: "center" });
        }
        doc.save(`${formData.fullName || "Faculty"}_Application_2026.pdf`);
    };

    // ─── Render Step ───────────────────────────────────────────────────────────
    const renderStep = () => {
        const isCorrectionMode = formData.status === 'need_correction';
        const isReadOnly = isSubmitted || ['approved', 'rejected', 'under_review', 'pending', 'seen'].includes(formData.status);
        const props = {
            formData, handleInput, setFormData,
            academics, setAcademics,
            publications, setPublications,
            research, setResearch,
            employment, setEmployment,
            referees, setReferees,
            COUNTRY_DATA,
            corrections,
            verification,
            isCorrectionMode,
            isReadOnly: isCorrectionMode ? false : isReadOnly,
            errors: (showValidation || isCorrectionMode) ? errors : {},
            setErrors
        };
        switch (currentStep) {
            case 0: return <PersonalDetails {...props} onFileUpload={handleFileUpload} />;
            case 1: return <AcademicRecord {...props} />;
            case 2: return <Publications {...props} />;
            case 3: return <Employment {...props} />;
            case 4: return <Research {...props} />;
            case 5: return <Referees {...props} />;
            case 6: return <Documents {...props} onFileUpload={handleFileUpload} />;
            case 7: return <ReviewSubmit {...props} corrections={corrections} onEdit={() => setCurrentStep(0)} syncWithDB={syncWithDB} downloadPDF={downloadPDF} handleResubmit={handleResubmit} resubmitting={resubmitting} isSubmitted={isSubmitted} />;
            default: return null;
        }
    };

    // ─── Dashboard Home ────────────────────────────────────────────────────────
    const DashboardHome = () => {
        const pubCount = publications.filter(p => p.title).length;
        const expCount = employment.filter(e => e.org).length;
        const eduCount = academics.filter(a => a.degree).length;
        const refCount = referees.filter(r => r.name).length;
        const status = formData.status;

        const statCards = [
            { title: "Academic Degrees", value: eduCount, Icon: GraduationCap, color: 'from-blue-500 to-cyan-400', bg: 'bg-blue-50', text: 'text-blue-600' },
            { title: "Publications", value: pubCount, Icon: BookOpen, color: 'from-amber-500 to-yellow-400', bg: 'bg-amber-50', text: 'text-amber-600' },
            { title: "Experience", value: expCount, Icon: Briefcase, color: 'from-emerald-500 to-green-400', bg: 'bg-emerald-50', text: 'text-emerald-600' },
            { title: "Referees", value: refCount, Icon: UserCheck, color: 'from-indigo-500 to-violet-400', bg: 'bg-indigo-50', text: 'text-indigo-600' },
        ];

        const statusConfig = {
            approved: { bg: 'from-emerald-500 to-green-400', Icon: CheckCircle, label: 'SELECTED', desc: 'Congratulations! Your application has been approved.' },
            rejected: { bg: 'from-red-500 to-rose-400', Icon: XCircle, label: 'REJECTED', desc: 'Your application was not shortlisted.' },
            need_correction: { bg: 'from-amber-500 to-yellow-400', Icon: AlertTriangle, label: 'CHANGES NEEDED', desc: 'Admin has requested corrections to your application.' },
            submitted: { bg: 'from-cyan-500 to-blue-400', Icon: CheckCircle2, label: 'SUBMITTED ✓', desc: 'Application submitted. Awaiting review.' },
            resubmitted: { bg: 'from-cyan-500 to-blue-400', Icon: CheckCircle2, label: 'RESUBMITTED ✓', desc: 'Corrections submitted. Awaiting review.' },
            pending: { bg: 'from-violet-500 to-indigo-400', Icon: Clock, label: 'UNDER REVIEW', desc: 'Awaiting review by recruitment committee.' },
            seen: { bg: 'from-violet-500 to-indigo-400', Icon: Clock, label: 'UNDER REVIEW', desc: 'Being reviewed by the committee.' },
            under_review: { bg: 'from-violet-500 to-indigo-400', Icon: Clock, label: 'UNDER REVIEW', desc: 'Awaiting review by recruitment committee.' },
            draft: { bg: 'from-slate-600 to-slate-500', Icon: Rocket, label: 'DRAFT', desc: 'Complete all sections and submit your application.' },
        };
        const sc = statusConfig[status] || { bg: 'from-slate-600 to-slate-500', Icon: Rocket, label: 'DRAFT', desc: 'Complete all sections and submit.' };

        return (
            <div className="animate-fade-in-up">
                {/* ── Hero Banner ── */}
                <div className="relative overflow-hidden rounded-none" style={{ background: 'linear-gradient(135deg, #1e40af 0%, #3730a3 50%, #0f172a 100%)', minHeight: 180 }}>
                    {/* Animated blobs */}
                    <div className="absolute top-[-40px] right-[-40px] w-60 h-60 bg-white/10 rounded-full animate-blob" />
                    <div className="absolute bottom-[-40px] left-[-30px] w-48 h-48 bg-white/10 rounded-full animate-blob animation-delay-2000" />
                    <div className="absolute top-1/2 left-1/3 w-32 h-32 bg-white/5 rounded-full animate-blob animation-delay-4000" />

                    <div className="relative z-10 px-8 py-8 flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-sm text-white text-xs font-bold px-3 py-1 rounded-full border border-white/20">
                                    <Sparkles className="w-3 h-3" /> Faculty Portal
                                </span>
                            </div>
                            <h1 className="text-2xl font-extrabold text-white mb-1">
                                Welcome back, {formData.fullName || 'Future Faculty'} 👋
                            </h1>
                            <p className="text-white/75 text-sm">Track your application status and complete your profile.</p>
                        </div>
                        <div className="hidden md:flex flex-col items-end gap-1">
                            <span className="bg-white/20 backdrop-blur-sm text-white text-sm font-bold px-4 py-2 rounded-xl border border-white/20">
                                FAC-2026-{formData.idNumber?.slice(-4) || 'OPEN'}
                            </span>
                            <span className="text-white/60 text-xs">Synced: {new Date().toLocaleTimeString()}</span>
                        </div>
                    </div>
                </div>

                {/* ── Stat Cards ── */}
                <div className="p-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        {statCards.map(({ title, value, Icon, bg, text }) => (
                            <div key={title} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3 hover:-translate-y-0.5 transition-all duration-200 cursor-default">
                                <div className={`${bg} ${text} w-11 h-11 rounded-xl flex items-center justify-center shrink-0`}>
                                    <Icon className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="text-2xl font-extrabold text-slate-800 leading-none">{value}</p>
                                    <p className="text-slate-500 text-xs font-medium mt-0.5">{title}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Action Required Banner */}
                    {formData.applicant_remark && status === 'need_correction' && (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6 flex items-start gap-4">
                            <div className="w-10 h-10 bg-amber-400 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow">
                                <AlertTriangle className="w-5 h-5 text-white" />
                            </div>
                            <div className="flex-1">
                                <h5 className="font-bold text-amber-900 mb-1">Action Required</h5>
                                <p className="text-amber-700 text-sm mb-3">Admin has requested changes to your application.</p>
                                <div className="bg-white border border-amber-200 rounded-xl p-3 text-slate-700 font-medium text-sm mb-3 italic">
                                    "{formData.applicant_remark}"
                                </div>
                                <button onClick={() => { setView('form'); setCurrentStep(0); }}
                                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-sm transition-all shadow">
                                    Fix &amp; Resubmit
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Progress + Status */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        {/* Progress card (2/3 width) */}
                        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h4 className="font-extrabold text-slate-800 text-base">Your Progress</h4>
                                    <p className="text-slate-400 text-sm">{completedStepsCount} of {steps.length - 1} sections completed</p>
                                </div>
                                <span className="text-3xl font-black" style={{ color: '#4f46e5' }}>{completionPercent}%</span>
                            </div>
                            {/* Progress bar */}
                            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-5">
                                <div className="h-full rounded-full transition-all duration-700 shadow-sm"
                                    style={{ width: `${completionPercent}%`, background: 'linear-gradient(90deg, #2563eb, #4f46e5)' }} />
                            </div>
                            {/* Step grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                {steps.map((s, i) => {
                                    const isComplete = stepCompletionStatuses[i];
                                    return (
                                        <button key={i} onClick={() => { setView('form'); setCurrentStep(i); }}
                                            className={`p-2.5 rounded-xl border text-center text-xs font-semibold transition-all hover:-translate-y-0.5 ${isComplete
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                : 'border-slate-100 bg-slate-50 text-slate-500 hover:bg-slate-100'
                                                }`}>
                                            {s}
                                        </button>
                                    );
                                })}
                            </div>
                            {isSubmitted && (
                                <div className="mt-5 pt-4 border-t border-slate-100 flex justify-center">
                                    <button onClick={downloadPDF}
                                        className="flex items-center gap-2 px-5 py-2.5 border border-slate-200 bg-white text-slate-700 font-bold rounded-xl text-sm hover:bg-slate-50 transition-all">
                                        <Download className="w-4 h-4" /> Download Application PDF
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Status card (1/3 width) */}
                        <div className={`rounded-2xl p-6 flex flex-col items-center justify-center text-center text-white relative overflow-hidden shadow-lg bg-gradient-to-br ${sc.bg}`}>
                            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                            <div className="relative z-10 flex flex-col items-center">
                                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 shadow">
                                    <sc.Icon className="w-8 h-8" />
                                </div>
                                <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-1">Status</p>
                                <h3 className="text-xl font-black mb-2">{sc.label}</h3>
                                <p className="text-white/75 text-xs leading-relaxed mb-4">{sc.desc}</p>
                                {(!status || status === 'draft') && !isSubmitted && (
                                    <button onClick={() => setView('form')}
                                        className="flex items-center gap-2 px-5 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white font-bold rounded-xl text-sm transition-all border border-white/20">
                                        Continue <ArrowRight className="w-4 h-4" />
                                    </button>
                                )}
                                <div className="mt-4 pt-4 border-t border-white/20 w-full text-xs text-white/60">
                                    Deadline: 15 Mar 2026
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // ─── Loading ───────────────────────────────────────────────────────────────
    if (loading) return (
        <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0d1b4b 0%, #1e3a8a 40%, #312e81 100%)' }}>
            <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/20 rounded-full filter blur-3xl animate-blob" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-500/20 rounded-full filter blur-3xl animate-blob animation-delay-2000" />
            <div className="relative z-10 flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-indigo-300 animate-spin" />
                </div>
                <p className="text-white/85 font-semibold text-base">Loading Faculty Portal...</p>
            </div>
        </div>
    );

    const status = formData.status;
    const isCorrectionMode = status === 'need_correction';

    return (
        <div className="faculty-portal-wrap flex min-h-screen bg-gray-50" style={{ fontFamily: 'Plus Jakarta Sans, Inter, sans-serif' }}>

            {/* ─── TOAST NOTIFICATIONS ─── */}
            <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 pointer-events-none" style={{ maxWidth: 360 }}>
                {toasts.map(t => (
                    <div key={t.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl border font-semibold text-sm shadow-lg pointer-events-auto animate-slide-down ${t.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
                        t.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-blue-50 border-blue-200 text-blue-800'
                        }`}>
                        <span>{t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}</span>
                        <span className="flex-1">{t.message}</span>
                    </div>
                ))}
            </div>

            {/* ─── SIDEBAR ─── */}
            <aside style={{
                width: 285, minHeight: "100vh",
                background: "linear-gradient(180deg, #0f0e1a 0%, #0d1330 40%, #0a0f28 100%)",
                display: "flex", flexDirection: "column",
                position: "sticky", top: 0, overflow: "hidden",
                borderRight: "1px solid rgba(99,102,241,0.15)",
                boxShadow: "4px 0 32px rgba(0,0,0,0.4)",
                flexShrink: 0, zIndex: 30
            }}>
                {/* Decorative background orbs */}
                <div className="sidebar-orb-1" style={{
                    position: "absolute", top: "-60px", left: "-40px",
                    width: 200, height: 200, borderRadius: "50%",
                    background: "radial-gradient(circle, #6366f1 0%, transparent 70%)",
                    pointerEvents: "none",
                }} />
                <div className="sidebar-orb-2" style={{
                    position: "absolute", bottom: "80px", right: "-60px",
                    width: 160, height: 160, borderRadius: "50%",
                    background: "radial-gradient(circle, #8b5cf6 0%, transparent 70%)",
                    pointerEvents: "none",
                }} />
                {/* Grid overlay */}
                <div style={{
                    position: "absolute", inset: 0,
                    backgroundImage: "linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)",
                    backgroundSize: "28px 28px", pointerEvents: "none",
                }} />

                {/* ── Logo / Header ── */}
                <div style={{
                    padding: "20px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)",
                    display: "flex", alignItems: "center", gap: 12, position: "relative", zIndex: 1,
                }}>
                    <div className="sidebar-logo-float" style={{
                        width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                        background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        boxShadow: "0 0 20px #6366f155, 0 4px 12px rgba(0,0,0,0.4)",
                    }}>
                        <Building2 style={{ width: 22, height: 22, color: "#fff" }} />
                    </div>
                    <div className="sidebar-slide-label" style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 15, fontWeight: 800, color: "#fff", letterSpacing: "-0.3px" }}>
                            Faculty Portal
                        </div>
                        <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 600, marginTop: 1 }}>
                            ● RECRUITMENT 2026
                        </div>
                    </div>
                </div>

                {/* Nav */}
                <nav style={{ flex: 1, padding: "16px 12px", overflowY: "auto", position: "relative", zIndex: 1 }} className="custom-scrollbar">

                    {/* Navigation Label */}
                    <div className="sidebar-slide-label" style={{
                        padding: "4px 8px 10px", fontSize: 10, fontWeight: 700,
                        color: "rgba(165,180,252,0.5)", letterSpacing: "0.12em",
                        textTransform: "uppercase"
                    }}>
                        Navigation
                    </div>

                    {/* Main nav */}
                    {[{ id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard, color: '#818cf8' }, { id: 'track', label: 'Track Application', Icon: Search, color: '#f472b6' }].map(({ id, label, Icon, color }) => {
                        const isActive = view === id;
                        return (
                            <button key={id} onClick={() => setView(id)}
                                className={isActive ? "" : "sidebar-nav-item"}
                                style={{
                                    display: "flex", alignItems: "center", gap: 12,
                                    width: "100%", padding: "11px 14px", marginBottom: 4,
                                    justifyContent: "flex-start", borderRadius: 12, border: "none", cursor: "pointer",
                                    borderLeft: isActive ? `3px solid ${color}` : "3px solid transparent",
                                    background: isActive ? `linear-gradient(135deg, ${color}22 0%, ${color}11 100%)` : "transparent",
                                    boxShadow: isActive ? `0 0 20px ${color}22` : "none",
                                    transition: "all 0.22s ease", position: "relative",
                                }}>
                                {isActive && (
                                    <div style={{
                                        position: "absolute", top: 0, left: 0, bottom: 0, width: 3,
                                        background: `linear-gradient(180deg, ${color} 0%, ${color}88 100%)`,
                                        borderRadius: "0 2px 2px 0", boxShadow: `0 0 10px ${color}`,
                                    }} />
                                )}
                                <div style={{
                                    width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    background: isActive ? `linear-gradient(135deg, ${color}33, ${color}11)` : "rgba(255,255,255,0.05)",
                                    boxShadow: isActive ? `0 0 12px ${color}66` : "none", transition: "all 0.22s ease",
                                }}>
                                    <Icon style={{ width: 17, height: 17, color: isActive ? color : "rgba(165,180,252,0.7)", transition: "color 0.2s" }} />
                                </div>
                                <span style={{ fontSize: 13.5, fontWeight: isActive ? 700 : 500, color: isActive ? "#fff" : "rgba(203,213,252,0.8)", transition: "color 0.2s" }}>
                                    {label}
                                </span>
                                {isActive && (
                                    <div className="sidebar-dot-dance" style={{
                                        marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: color, boxShadow: `0 0 6px ${color}`,
                                    }} />
                                )}
                            </button>
                        );
                    })}

                    {/* Correction Mode Alert Banner Removed */}

                    {/* Application Steps Label */}
                    <div className="sidebar-slide-label" style={{
                        padding: "16px 8px 10px", fontSize: 10, fontWeight: 700,
                        color: "rgba(165,180,252,0.5)", letterSpacing: "0.12em",
                        textTransform: "uppercase"
                    }}>
                        Application Steps
                    </div>

                    {steps.map((step, idx) => {
                        const prefixes = stepFieldPrefixes[step] || [];
                        const hasCorrection = Object.keys(corrections).some(k => prefixes.some(p => k === p || k.startsWith(p)));
                        const isActive = currentStep === idx && view === 'form';
                        const isComplete = idx < steps.length - 1 && isSectionComplete(steps[idx]);
                        const isLocked = false; // Intentionally disabled the lock to allow free navigation
                        const StepIcon = stepIconComponents[idx];

                        const color = "#34d399"; // Steps share a green/teal hue when active

                        return (
                            <button
                                key={`step-${idx}`}
                                onClick={() => {
                                    if (!isLocked) {
                                        setCurrentStep(idx);
                                        setView('form');
                                        if (window.innerWidth < 1024) setSidebarOpen(false);
                                    }
                                }}
                                className={isActive ? "" : (isLocked ? "" : "sidebar-nav-item")}
                                style={{
                                    display: "flex", alignItems: "center", gap: 12,
                                    width: "100%", padding: "10px 14px", marginBottom: 2,
                                    justifyContent: "flex-start", borderRadius: 12, border: "none",
                                    cursor: isLocked ? "not-allowed" : "pointer",
                                    borderLeft: isActive ? `3px solid ${color}` : "3px solid transparent",
                                    background: isActive ? `linear-gradient(135deg, ${color}22 0%, ${color}11 100%)` : "transparent",
                                    boxShadow: isActive ? `0 0 20px ${color}22` : "none",
                                    transition: "all 0.22s ease", position: "relative",
                                    opacity: isLocked ? 0.6 : 1
                                }}>
                                {isActive && (
                                    <div style={{
                                        position: "absolute", top: 0, left: 0, bottom: 0, width: 3,
                                        background: `linear-gradient(180deg, ${color} 0%, ${color}88 100%)`,
                                        borderRadius: "0 2px 2px 0", boxShadow: `0 0 10px ${color}`,
                                    }} />
                                )}
                                <div style={{
                                    width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    background: isActive ? `linear-gradient(135deg, ${color}33, ${color}11)` : "rgba(255,255,255,0.05)",
                                    boxShadow: isActive ? `0 0 12px ${color}66` : "none", transition: "all 0.22s ease",
                                }}>
                                    {StepIcon && <StepIcon style={{ width: 16, height: 16, color: isActive ? color : "rgba(165,180,252,0.7)", transition: "color 0.2s" }} />}
                                </div>
                                <span style={{ flex: 1, textAlign: "left", fontSize: 13, fontWeight: isActive ? 700 : 500, color: isActive ? "#fff" : "rgba(203,213,252,0.8)", transition: "color 0.2s", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {step}
                                </span>

                                {hasCorrection && <span className="w-2 h-2 rounded-full bg-red-400 shrink-0 ml-auto" style={{ animation: 'pulse-red 1.5s infinite' }} />}
                                {!hasCorrection && isComplete && <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 ml-auto" />}
                                {isLocked && <span className="text-indigo-400/40 text-[10px] ml-auto">🔒</span>}
                            </button>
                        );
                    })}

                    {/* ── Footer Actions ── */}
                    <div style={{
                        borderTop: "1px solid rgba(255,255,255,0.06)",
                        padding: "14px 12px", position: "relative", zIndex: 1,
                        display: "flex", flexDirection: "column", gap: 6
                    }}>
                        <button onClick={downloadPDF}
                            className="sidebar-nav-item"
                            style={{
                                width: "100%", display: "flex", alignItems: "center", gap: 10,
                                padding: "8px 14px", justifyContent: "flex-start",
                                borderRadius: 10, border: "none", cursor: "pointer", background: "transparent",
                            }}>
                            <div style={{
                                width: 30, height: 30, borderRadius: 8, background: "rgba(59,130,246,0.15)",
                                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                            }}>
                                <Download style={{ width: 15, height: 15, color: "#60a5fa" }} />
                            </div>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "#93c5fd" }}>Download PDF</span>
                        </button>

                        <button onClick={logout}
                            className="sidebar-logout-btn"
                            style={{
                                width: "100%", display: "flex", alignItems: "center", gap: 10,
                                padding: "8px 14px", justifyContent: "flex-start",
                                borderRadius: 10, border: "none", cursor: "pointer", background: "transparent",
                            }}>
                            <div style={{
                                width: 30, height: 30, borderRadius: 8, background: "rgba(239,68,68,0.15)",
                                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                            }}>
                                <LogOut style={{ width: 15, height: 15, color: "#f87171" }} />
                            </div>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "#fca5a5" }}>Sign Out</span>
                        </button>
                    </div>
                </nav>

                {/* User info */}
                <div className="relative z-10 p-4 border-t border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center text-white font-bold text-sm shadow">
                            {formData.fullName?.charAt(0)?.toUpperCase() || formData.email?.charAt(0)?.toUpperCase() || 'F'}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-white text-sm font-semibold truncate">{formData.fullName || 'Faculty Member'}</p>
                            <p className="text-indigo-300 text-[11px] truncate">{formData.email}</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* ─── MAIN CONTENT ─── */}
            <div className="flex-1 flex flex-col overflow-y-auto custom-scrollbar bg-gray-50">

                {view === 'dashboard' && <DashboardHome />}

                {view === 'track' && (
                    <div className="p-6">
                        <TrackApplication
                            status={formData.status}
                            isSubmitted={isSubmitted}
                            applicantRemark={formData.applicant_remark}
                            corrections={corrections}
                        />
                    </div>
                )}

                {view === 'form' && (
                    <div className="p-6">
                        <div className="max-w-4xl mx-auto">
                            {/* Status Banner */}
                            {status && (
                                <div className={`flex items-center justify-between gap-4 rounded-2xl p-4 mb-6 ${status === 'approved' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' :
                                    status === 'rejected' ? 'bg-red-50 border border-red-200 text-red-800' :
                                        status === 'need_correction' ? 'bg-amber-50 border border-amber-200 text-amber-800' :
                                            status === 'pending' || status === 'seen' ? 'bg-blue-50 border border-blue-200 text-blue-800' :
                                                'bg-white border border-slate-200 text-slate-600'
                                    }`}>
                                    <div className="flex items-center gap-3">
                                        {status === 'approved' && <CheckCircle className="w-5 h-5" />}
                                        {status === 'rejected' && <AlertCircle className="w-5 h-5" />}
                                        {status === 'need_correction' && <AlertCircle className="w-5 h-5" />}
                                        {(status === 'pending' || status === 'seen') && <Clock className="w-5 h-5" />}
                                        <div>
                                            <p className="font-bold text-sm uppercase tracking-wide">{status.replace('_', ' ')}</p>
                                            <p className="text-xs opacity-75">
                                                {status === 'approved' && "Your application has been selected for next round."}
                                                {status === 'rejected' && "Application not shortlisted."}
                                                {status === 'need_correction' && "Please address the highlighted corrections and resubmit."}
                                                {(status === 'pending' || status === 'seen') && "Awaiting review by recruitment committee."}
                                            </p>
                                        </div>
                                    </div>
                                    {isCorrectionMode && (
                                        <button onClick={handleResubmit} disabled={resubmitting}
                                            className="shrink-0 px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-sm transition-all disabled:opacity-60">
                                            {resubmitting ? 'Submitting...' : 'Submit Corrections'}
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Step Navigation */}
                            <div className="flex items-center justify-between mb-5">
                                <button disabled={currentStep === 0 || isSaving} onClick={() => setCurrentStep(prev => prev - 1)}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-all disabled:opacity-50 shadow-sm">
                                    <ArrowLeft className="w-4 h-4" /> Previous
                                </button>
                                <div className="text-center">
                                    <h4 className="font-extrabold text-slate-800 text-lg mb-0">{steps[currentStep]}</h4>
                                    <p className="text-slate-400 text-xs mt-0.5">
                                        Step {currentStep + 1} of {steps.length}
                                        {lastSaved && <span className="ml-2 text-emerald-600 font-semibold">· Saved {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
                                    </p>
                                </div>
                                {currentStep < steps.length - 1 ? (
                                    <button
                                        disabled={isSaving}
                                        onClick={handleNextStep}
                                        className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-indigo-200/50">
                                        {isSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : <>Save & Next <ArrowRight className="w-4 h-4" /></>}
                                    </button>
                                ) : <div className="w-32" />}
                            </div>

                            {/* Progress bar */}
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-6">
                                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${completionPercent}%`, background: 'linear-gradient(90deg, #4f46e5, #8b5cf6)' }} />
                            </div>

                            {/* Form Card */}
                            <div className="bg-white rounded-2xl border border-slate-100 shadow-md mb-5">
                                <div className="p-6 md:p-8">
                                    <div className="form-content-area animate-fade-in">
                                        {renderStep()}
                                    </div>
                                    {currentStep !== steps.length - 1 && (
                                        <div className="flex justify-center mt-6 pt-5 border-t border-slate-100">
                                            <button onClick={() => syncWithDB(false)} disabled={isSaving || isSubmitting}
                                                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all disabled:opacity-60 shadow-lg shadow-emerald-200/50">
                                                {isSaving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : <><Save className="w-4 h-4" />Save Progress</>}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FacultyPortalDashboard;

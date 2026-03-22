import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaUser, FaGraduationCap, FaBuilding, FaBook, FaFlask, FaUsers, FaFileAlt, FaCheck, FaExclamationCircle, FaSignOutAlt } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API = `${API_BASE_URL}/api`;

// Import Section Components
import PersonalDetails from './PersonalDetails';
import AcademicRecord from './AcademicRecord';
import Employment from './Employment';
import Publications from './Publications';
import Research from './Research';
import Referees from './Referees';
import Documents from './Documents';
import ReviewSubmit from './ReviewSubmit';
import FacultyStudentManagement from './FacultyStudentManagement';

// --- Focused Correction View Component ---
const CorrectionView = ({ application, corrections, handleInput, setAcademics, setEmployment, setPublications, setResearch, setReferees, handleResubmit, resubmitting }) => {
    // Helper to render the appropriate input for a field
    const renderInput = (fieldKey, sectionName) => {
        const value = application.form_data?.[fieldKey] || "";

        // Check if it's a dynamic list item (e.g., academics_0_degree)
        if (fieldKey.includes('_')) {
            const parts = fieldKey.split('_');
            const root = parts[0];
            const index = parseInt(parts[1]);
            const subKey = parts.slice(2).join('_');

            const item = application[root]?.[index];
            if (!item) return <div className="text-danger small">Field data missing</div>;

            const handleListInput = (e) => {
                const newList = [...application[root]];
                newList[index] = { ...newList[index], [subKey]: e.target.value };
                if (root === 'academics') setAcademics(newList);
                else if (root === 'employment') setEmployment(newList);
                else if (root === 'publications') setPublications(newList);
                else if (root === 'research') setResearch(newList);
                else if (root === 'referees') setReferees(newList);
            };

            return (
                <input
                    type="text"
                    className="form-control border-primary shadow-sm"
                    value={item[subKey] || ""}
                    onChange={handleListInput}
                    placeholder={`Enter updated ${subKey.replace(/([A-Z])/g, ' $1').toLowerCase()}...`}
                />
            );
        }

        // Standard form_data field
        return (
            <input
                name={fieldKey}
                type="text"
                className="form-control border-primary shadow-sm"
                value={application.form_data?.[fieldKey] || ""}
                onChange={handleInput}
                placeholder={`Enter updated value...`}
            />
        );
    };

    const flatCorrections = [];
    Object.keys(corrections).forEach(section => {
        Object.keys(corrections[section]).forEach(fieldKey => {
            flatCorrections.push({
                section,
                fieldKey,
                remark: corrections[section][fieldKey]
            });
        });
    });

    return (
        <div className="correction-page-view min-vh-100 bg-white">
            <div className="sticky-top bg-white border-bottom shadow-sm p-3 d-flex justify-content-between align-items-center z-3">
                <div className="d-flex align-items-center gap-3">
                    <h5 className="fw-bold mb-0 text-dark">Submission Correction Mode</h5>
                    <span className="badge bg-warning text-dark px-3 py-2 rounded-pill shadow-sm">
                        Action Required: {flatCorrections.length} field(s)
                    </span>
                </div>
                <button
                    className="btn btn-primary px-5 rounded-pill shadow fw-bold animate-pulse"
                    onClick={handleResubmit}
                    disabled={resubmitting || flatCorrections.length === 0}
                >
                    {resubmitting ? "Submitting..." : "Submit Correction"}
                </button>
            </div>

            <div className="container py-5" style={{ maxWidth: '800px' }}>
                <div className="alert alert-info border-0 shadow-sm rounded-4 p-4 mb-5 d-flex gap-3 align-items-start">
                    <div className="bg-info bg-opacity-10 text-info rounded-circle p-2 flex-shrink-0">
                        <FaExclamationCircle size={24} />
                    </div>
                    <div>
                        <h6 className="fw-bold text-dark mb-1">How to complete your correction:</h6>
                        <ul className="mb-0 small text-secondary">
                            <li>Review the administrator's feedback for each flagged field.</li>
                            <li>Type the updated information in the provided input boxes.</li>
                            <li>Click the <strong>Submit Correction</strong> button at the top once all fields are updated.</li>
                        </ul>
                    </div>
                </div>

                <div className="d-flex flex-column gap-4">
                    {flatCorrections.map((corr, idx) => (
                        <div key={idx} className="card border-0 shadow-sm rounded-4 overflow-hidden border-start border-warning" style={{ borderLeftWidth: '6px !important' }}>
                            <div className="card-header bg-light-subtle p-3 border-bottom d-flex align-items-center gap-2">
                                <span className="text-warning"><FaExclamationCircle /></span>
                                <h6 className="fw-bold mb-0 text-dark">
                                    {corr.section} &rsaquo; <span className="text-secondary">{corr.fieldKey.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}</span>
                                </h6>
                            </div>
                            <div className="card-body p-4 bg-white">
                                <div className="mb-3">
                                    <label className="small fw-bold text-uppercase text-secondary ls-1 mb-2">Administrator's Instructions</label>
                                    <div className="p-3 bg-warning bg-opacity-10 rounded-3 text-dark fst-italic border border-warning-subtle">
                                        "{corr.remark}"
                                    </div>
                                </div>
                                <div>
                                    <label className="small fw-bold text-uppercase text-secondary ls-1 mb-2">Updated Information</label>
                                    {renderInput(corr.fieldKey, corr.section)}
                                </div>
                            </div>
                        </div>
                    ))}

                    {flatCorrections.length === 0 && (
                        <div className="text-center py-5">
                            <FaCheck className="text-success fs-1 mb-3" />
                            <h5 className="fw-bold text-dark">No Corrections Pending</h5>
                            <p className="text-secondary">All requested changes have been addressed. You can now resubmit.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const FacultyDashboard = () => {
    const { user, logout: onLogout } = useAuth();
    const [activeSection, setActiveSection] = useState('personal');
    const [application, setApplication] = useState(null);
    const [corrections, setCorrections] = useState({}); // { sectionName: { fieldKey: feedback } }
    const [loading, setLoading] = useState(true);
    const [resubmitting, setResubmitting] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(new Date());

    // Section Configuration with Icons
    const sections = [
        { id: 'personal', label: 'Personal Information', icon: <FaUser />, component: PersonalDetails },
        { id: 'academics', label: 'Academic Qualifications', icon: <FaGraduationCap />, component: AcademicRecord },
        { id: 'employment', label: 'Employment History', icon: <FaBuilding />, component: Employment },
        { id: 'publications', label: 'Publications', icon: <FaBook />, component: Publications },
        { id: 'research', label: 'Research Statements', icon: <FaFlask />, component: Research },
        { id: 'referees', label: 'Referees', icon: <FaUsers />, component: Referees },
        { id: 'documents', label: 'Documents', icon: <FaFileAlt />, component: Documents },
        { id: 'students', label: 'My Students', icon: <FaUsers />, component: FacultyStudentManagement },
        { id: 'review', label: 'Review & Submit', icon: <FaCheck />, component: ReviewSubmit },
    ];

    useEffect(() => {
        if (user) {
            fetchApplicationData();
            // Poll for status updates
            const interval = setInterval(() => fetchApplicationData(true), 5000);
            return () => clearInterval(interval);
        }
    }, [user]);

    const fetchApplicationData = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const token = user?.token;
            if (!token) return; // Wait for token

            const url = `${API}/faculty-profiles/me/`;
            const res = await axios.get(url, {
                headers: { 'Authorization': `Token ${token}` }
            });
            if (res.data && res.data.application_found !== false) {
                setApplication(res.data);

                // Fetch corrections if needed
                if (res.data.status === 'need_correction') {
                    const corrRes = await axios.get(`${API}/faculty-profiles/${res.data.id}/corrections/`, {
                        headers: { 'Authorization': `Token ${user.token}` }
                    });

                    // Transform list to map: { "Personal Information": { "mobile": "Invalid" } }
                    const corrMap = {};
                    const correctionsList = corrRes.data.corrections || []; // Access the list correctly

                    correctionsList.forEach(c => {
                        if (!corrMap[c.section_name]) corrMap[c.section_name] = {};
                        corrMap[c.section_name][c.field_name] = c.admin_remark;
                    });
                    setCorrections(corrMap);
                } else {
                    setCorrections({});
                }
            } else {
                // Initialize default application if none found
                setApplication({
                    id: null,
                    full_name: user?.full_name || '',
                    email: user?.email || '',
                    status: 'draft',
                    isSubmitted: false,
                    form_data: { email: user?.email || '' },
                    academics: [],
                    employment: [],
                    publications: [],
                    research: [],
                    referees: []
                });
            }
        } catch (err) {
            console.error("Failed to fetch application", err);
        } finally {
            if (!silent) setLoading(false);
            setLastUpdated(new Date());
        }
    };

    // State Updaters
    const handleInput = (e) => {
        const { name, value } = e.target;
        setApplication(prev => ({
            ...prev,
            formData: { ...prev.form_data, [name]: value },
            form_data: { ...prev.form_data, [name]: value }
        }));
    };

    const clearCorrectionPrefix = (prefix) => {
        // Keep corrections until actual resubmission
    };

    const setAcademics = (newAcademics) => {
        setApplication(prev => ({ ...prev, academics: newAcademics }));
        clearCorrectionPrefix('academic_');
    };
    const setEmployment = (newEmployment) => {
        setApplication(prev => ({ ...prev, employment: newEmployment }));
        clearCorrectionPrefix('employment_');
    };
    const setPublications = (newPubs) => {
        setApplication(prev => ({ ...prev, publications: newPubs }));
        clearCorrectionPrefix('publication_');
    };
    const setResearch = (newResearch) => {
        setApplication(prev => ({ ...prev, research: newResearch }));
        clearCorrectionPrefix('research_');
    };
    const setReferees = (newReferees) => {
        setApplication(prev => ({ ...prev, referees: newReferees }));
        clearCorrectionPrefix('referee_');
    };

    const handleFileUpload = async (id, file) => {
        // In a real app, upload to S3/Cloudinary here and get URL
        // For now, we simulate by creating a fake URL or just storing filename
        const fakeUrl = `https://fake-s3-bucket.com/${file.name}`;
        console.log(`Uploaded ${file.name} for ${id}`);

        setApplication(prev => ({
            ...prev,
            formData: { ...prev.form_data, [id]: fakeUrl },
            form_data: { ...prev.form_data, [id]: fakeUrl }
        }));
    };

    // Save Application Draft (Auto-save or Manual)
    const saveApplication = async (isFinal = false, silent = false) => {
        try {
            const token = user?.token;
            await axios.patch(`${API}/faculty-profiles/${application.id}/`, {
                form_data: application.form_data, // Ensure these are up to date from state
                academics: application.academics,
                employment: application.employment,
                publications: application.publications,
                research: application.research,
                referees: application.referees,
                status: isFinal ? 'submitted' : application.status,
                is_submitted: isFinal ? true : application.is_submitted
            }, {
                headers: { 'Authorization': `Token ${token}` }
            });

            if (!silent) {
                if (isFinal) {
                    alert("Application Submitted Successfully!");
                    setApplication(prev => ({ ...prev, isSubmitted: true, status: 'pending' }));
                    window.scrollTo(0, 0);
                } else {
                    alert("Draft Saved Successfully");
                }
            }
        } catch (err) {
            console.error("Save failed", err);
            if (!silent) alert("Failed to save application.");
            throw err; // Re-throw to handle in handleResubmit
        }
    };

    const handleResubmit = async () => {
        if (!window.confirm("Have you addressed all corrections? This will send your application back for review.")) return;

        setResubmitting(true);
        try {
            // 1. Collect current values for all flagged fields to resolve them
            const correctedFields = {};

            // Flatten the nested corrections map to find all flagged fields
            Object.values(corrections).forEach(sectionCorrections => {
                Object.keys(sectionCorrections).forEach(fieldKey => {
                    // Extract value from application state based on field key
                    // This mirrors the logic in the backend submit_corrections to find value
                    // simplified here: we usually look in form_data, or specific arrays

                    let value = null;

                    if (fieldKey.includes('_')) {
                        const parts = fieldKey.split('_');
                        const root = parts[0];
                        const index = parseInt(parts[1]);
                        const subKey = parts.slice(2).join('_');

                        if (application[root] && application[root][index]) {
                            value = application[root][index][subKey];
                        }
                    } else if (application.form_data && application.form_data[fieldKey] !== undefined) {
                        value = application.form_data[fieldKey];
                    } else if (application[fieldKey] !== undefined) {
                        value = application[fieldKey];
                    }

                    if (value !== null && value !== undefined) {
                        correctedFields[fieldKey] = value;
                    }
                });
            });

            const token = user?.token;
            await axios.post(`${API}/faculty-profiles/${application.id}/resubmit/`, {
                correction_data: correctedFields
            }, {
                headers: { 'Authorization': `Token ${token}` }
            });

            alert("Application Resubmitted Successfully!");
            fetchApplicationData();
        } catch (err) {
            console.error(err);
            alert("Failed to resubmit. Please try again.");
        } finally {
            setResubmitting(false);
        }
    };

    if (loading) return <div className="p-5 text-center">Loading Application...</div>;
    if (!application) return <div className="p-5 text-center text-danger">No Application Found</div>;

    const ActiveComponent = sections.find(s => s.id === activeSection)?.component || PersonalDetails;
    const activeSectionLabel = sections.find(s => s.id === activeSection)?.label;

    // Get corrections for CURRENT active section
    const currentSectionCorrections = corrections[activeSectionLabel] || {};

    if (application.status === 'need_correction') {
        return (
            <CorrectionView
                application={application}
                corrections={corrections}
                handleInput={handleInput}
                setAcademics={setAcademics}
                setEmployment={setEmployment}
                setPublications={setPublications}
                setResearch={setResearch}
                setReferees={setReferees}
                handleResubmit={handleResubmit}
                resubmitting={resubmitting}
            />
        );
    }

    return (
        <div className="d-flex min-vh-100 bg-light">
            {/* SIDEBAR NAVIGATION */}
            <div className="bg-white border-end shadow-sm d-flex flex-column" style={{ width: '280px', position: 'sticky', top: 0, height: '100vh' }}>
                <div className="p-4 border-bottom">
                    <h5 className="fw-bold text-primary mb-0">Faculty Portal</h5>
                    <small className="text-muted">Application #{application.application_no || application.id}</small>
                    <div className="mt-2 text-uppercase fw-bold badge bg-warning text-dark">
                        {application.status?.replace('_', ' ')}
                    </div>
                </div>

                <div className="flex-grow-1 overflow-auto py-3">
                    <ul className="nav flex-column px-2 gap-1">
                        {sections.map(section => {
                            // Check if this section has any corrections
                            const hasCorrection = corrections[section.label] && Object.keys(corrections[section.label]).length > 0;
                            const isActive = activeSection === section.id;

                            return (
                                <li key={section.id} className="nav-item">
                                    <button
                                        onClick={() => setActiveSection(section.id)}
                                        className={`nav-link w-100 text-start d-flex align-items-center justify-content-between px-3 py-2 rounded-3 transition-all ${isActive ? 'bg-primary text-white shadow-sm' : 'text-secondary hover-bg-light'}`}
                                    >
                                        <div className="d-flex align-items-center gap-3">
                                            <span className={isActive ? 'text-white-50' : 'text-muted'}>{section.icon}</span>
                                            <span className="fw-medium">{section.label}</span>
                                        </div>
                                        {hasCorrection && (
                                            <FaExclamationCircle className={isActive ? 'text-white' : 'text-danger'} title="Correction Required" />
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                <div className="p-3 border-top bg-light">
                    <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-3">
                            <div className="bg-dark text-white rounded-circle d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}>
                                {application.full_name?.charAt(0) || application.email?.charAt(0).toUpperCase()}
                            </div>
                            <div className="small lh-sm">
                                <div className="fw-bold text-dark text-truncate" style={{ maxWidth: '120px' }}>{application.full_name || 'New Faculty'}</div>
                                <div className="text-muted text-truncate" style={{ maxWidth: '120px' }}>{application.email}</div>
                            </div>
                        </div>
                        <button className="btn btn-sm btn-outline-danger border-0 p-2" title="Sign Out" onClick={onLogout}>
                            <FaSignOutAlt />
                        </button>
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT AREA */}
            <div className="flex-grow-1 d-flex flex-column h-100 overflow-auto">
                {/* Top Status Banner */}
                <div className={`p-3 border-bottom d-flex align-items-center justify-content-center gap-2 text-center
                    ${application.status === 'approved' ? 'bg-success-subtle text-success-emphasis border-success' :
                        application.status === 'rejected' ? 'bg-danger-subtle text-danger-emphasis border-danger' :
                            application.status === 'need_correction' ? 'bg-warning-subtle text-warning-emphasis border-warning' :
                                application.isSubmitted ? 'bg-info-subtle text-info-emphasis border-info' :
                                    'bg-light text-secondary border-secondary'}`}
                    style={{ position: 'relative' }}
                >
                    {application.status === 'approved' && <><FaCheck className="fs-5" /> <strong>Congratulations! Your application has been approved.</strong></>}
                    {application.status === 'rejected' && <><FaExclamationCircle className="fs-5" /> <strong>Application Rejected.</strong> {application.admin_note && <span>Reason: {application.admin_note}</span>}</>}
                    {application.status === 'need_correction' && <><FaExclamationCircle className="fs-5" /> <strong>Action Required:</strong> Please address the corrections requested below.</>}
                    {application.status === 'pending' && <><FaCheck className="fs-5" /> <strong>Application Submitted.</strong> Awaiting further review.</>}
                    {!application.isSubmitted && application.status !== 'need_correction' && <><FaFileAlt className="fs-5" /> <strong>Application Draft.</strong> complete all sections and submit.</>}

                    <div style={{ position: 'absolute', right: '10px', fontSize: '0.7rem', opacity: 0.6 }} className="d-none d-md-block">
                        Last Sync: {lastUpdated.toLocaleTimeString()}
                    </div>
                </div>

                <div className="p-5 mx-auto w-100" style={{ maxWidth: '900px' }}>
                    <div className="d-flex align-items-center justify-content-between mb-4">
                        <h4 className="fw-bold mb-0">{activeSectionLabel}</h4>
                        {application.verification?.[`_section_status_${activeSection}`]?.status === 'correction' && (
                            <span className="badge bg-warning text-dark px-3 py-2 rounded-pill shadow-sm">
                                <FaExclamationCircle className="me-1" /> Correction Required
                            </span>
                        )}
                    </div>

                    {/* Section-wide Correction Message Overlay */}
                    {application.verification?.[`_section_status_${activeSection}`]?.status === 'correction' &&
                        application.verification?.[`_section_status_${activeSection}`]?.remarks && (
                            <div className="alert alert-warning border-0 shadow-sm rounded-4 p-4 mb-4 animate-slide-down">
                                <div className="d-flex gap-3">
                                    <div className="bg-warning bg-opacity-25 text-warning rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 48, height: 48 }}>
                                        <FaExclamationCircle size={24} />
                                    </div>
                                    <div>
                                        <h6 className="fw-bold text-dark mb-1">Feedback from Administrator</h6>
                                        <p className="text-secondary mb-0 fst-italic">"{application.verification?.[`_section_status_${activeSection}`].remarks}"</p>
                                    </div>
                                </div>
                            </div>
                        )}

                    <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                        <div className="card-body p-4">
                            {/* Render the Active Section Component with proper props */}
                            <ActiveComponent
                                applicationId={application.id}

                                // Common Props
                                corrections={currentSectionCorrections}
                                handleInput={handleInput}
                                onFileUpload={handleFileUpload}
                                isCorrectionMode={application.status === 'need_correction'}
                                isReadOnly={
                                    application.isSubmitted ||
                                    application.status === 'pending' ||
                                    application.status === 'approved' ||
                                    application.status === 'rejected' ||
                                    (application.status === 'need_correction' &&
                                        application.verification?.[`_section_status_${activeSection}`]?.status !== 'correction')
                                }
                                verification={application.verification || {}}
                                isSubmitted={application.isSubmitted}
                                onEdit={() => setActiveSection('personal')}
                                syncWithDB={saveApplication}
                                downloadPDF={() => alert("PDF Download feature coming soon!")}

                                // Data Props
                                formData={application.form_data || {}}
                                academics={application.academics || []}
                                employment={application.employment || []}
                                publications={application.publications || []}
                                research={application.research || []}
                                referees={application.referees || []}

                                // State Setters
                                setAcademics={setAcademics}
                                setEmployment={setEmployment}
                                setPublications={setPublications}
                                setResearch={setResearch}
                                setReferees={setReferees}
                                handleResubmit={handleResubmit}
                                resubmitting={resubmitting}

                                onNext={() => {
                                    saveApplication(false, true); // Auto-save on next (isFinal=false, silent=true)
                                    const idx = sections.findIndex(s => s.id === activeSection);
                                    if (idx < sections.length - 1) setActiveSection(sections[idx + 1].id);
                                }}
                            />
                        </div>
                    </div>


                </div>
            </div>
        </div>
    );
};
export default FacultyDashboard;

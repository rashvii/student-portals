import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaCheckCircle, FaExclamationTriangle, FaTimes, FaChevronDown, FaChevronUp } from 'react-icons/fa';

const API = "http://localhost:8000/api";

const getSections = (app) => {
    const f = app.formData || {};
    const sections = [];

    // 1. Personal Information — keys match PersonalDetails.jsx field names
    sections.push({
        id: 'personal',
        label: 'Personal Information',
        fields: [
            { key: 'fullName', label: 'Full Name' },
            { key: 'guardianName', label: 'Guardian Name' },
            { key: 'email', label: 'Email Address' },
            { key: 'mobile', label: 'Mobile Number' },
            { key: 'dob', label: 'Date of Birth' },
            { key: 'gender', label: 'Gender' },
            { key: 'category', label: 'Category' },
            { key: 'isDisabled', label: 'Physically Challenged' },
            { key: 'nationality', label: 'Nationality' },
            { key: 'maritalStatus', label: 'Marital Status' },
            { key: 'currentAddress', label: 'Current Address' },
            { key: 'permanentAddress', label: 'Permanent Address' },
            { key: 'idNumber', label: 'Aadhar/ID Number' },
            { key: 'profilePhoto', label: 'Profile Photo' }
        ]
    });

    // 2. Academic Qualifications — keys: academics_${i}_degree etc. + phd fields
    const academicFields = [
        ...(app.academics || []).flatMap((a, i) => [
            { key: `academics_${i}_degree`, label: `Degree ${i + 1} — Degree Name` },
            { key: `academics_${i}_univ`, label: `Degree ${i + 1} — University` },
            { key: `academics_${i}_yearOfPassing`, label: `Degree ${i + 1} — Year of Passing` },
            { key: `academics_${i}_result`, label: `Degree ${i + 1} — Result / Grade` },
        ]),
        { key: 'specialization', label: 'Field of Specialization' },
        { key: 'phdTitle', label: 'Ph.D. Thesis Title' },
        { key: 'phdUniv', label: 'Ph.D. University' },
        { key: 'phdVivaDate', label: 'Ph.D. Viva/Defense Date' },
        { key: 'phdStatus', label: 'Ph.D. Status' }
    ];
    sections.push({ id: 'academics', label: 'Education & Qualifications', fields: academicFields });

    // 3. Employment History — keys: employment_${i}_org etc.
    if (app.employment?.length > 0) {
        sections.push({
            id: 'employment',
            label: 'Experience & Employment',
            fields: app.employment.flatMap((e, i) => [
                { key: `employment_${i}_org`, label: `Job ${i + 1} — Organization` },
                { key: `employment_${i}_post`, label: `Job ${i + 1} — Post / Designation` },
                { key: `employment_${i}_from`, label: `Job ${i + 1} — From Date` },
                { key: `employment_${i}_to`, label: `Job ${i + 1} — To Date` },
            ])
        });
    }

    // 4. Publications — keys: publications_${i}_title etc.
    if (app.publications?.length > 0) {
        sections.push({
            id: 'publications',
            label: 'Publications',
            fields: app.publications.flatMap((p, i) => [
                { key: `publications_${i}_title`, label: `Publication ${i + 1} — Title` },
                { key: `publications_${i}_journal`, label: `Publication ${i + 1} — Journal/Conference` },
                { key: `publications_${i}_year`, label: `Publication ${i + 1} — Year` },
                { key: `publications_${i}_impact`, label: `Publication ${i + 1} — Impact Factor` },
            ])
        });
    }

    // 5. Research Projects — keys: research_${i}_title etc.
    if (app.research?.length > 0) {
        sections.push({
            id: 'research',
            label: 'Research Projects',
            fields: app.research.flatMap((r, i) => [
                { key: `research_${i}_title`, label: `Project ${i + 1} — Title` },
                { key: `research_${i}_agency`, label: `Project ${i + 1} — Funding Agency` },
                { key: `research_${i}_period`, label: `Project ${i + 1} — Period` },
                { key: `research_${i}_amount`, label: `Project ${i + 1} — Amount` },
                { key: `research_${i}_status`, label: `Project ${i + 1} — Status` },
            ])
        });
    }

    // 6. Referees — keys: referees_${i}_name etc.
    if (app.referees?.filter(r => r.name || r.email).length > 0) {
        sections.push({
            id: 'referees',
            label: 'Referees',
            fields: app.referees.filter(r => r.name || r.email).flatMap((r, i) => [
                { key: `referees_${i}_name`, label: `Referee ${i + 1} — Name` },
                { key: `referees_${i}_designation`, label: `Referee ${i + 1} — Designation` },
                { key: `referees_${i}_org`, label: `Referee ${i + 1} — Organization` },
                { key: `referees_${i}_email`, label: `Referee ${i + 1} — Email` },
                { key: `referees_${i}_phone`, label: `Referee ${i + 1} — Phone` },
            ])
        });
    }

    // 7. Statements & Research Interests
    sections.push({
        id: 'statements',
        label: 'Statements & Interests',
        fields: [
            { key: 'researchInterests', label: 'Areas of Research Interest' },
            { key: 'teachingStatement', label: 'Proposed Teaching Statement' },
            { key: 'researchStatement', label: 'Proposed Research Statement' },
            { key: 'suitabilityStatement', label: 'Statement of Suitability' }
        ]
    });

    // 8. Documents
    sections.push({
        id: 'documents',
        label: 'Document Verification',
        fields: [
            { key: 'cv', label: 'CV / Resume' },
            { key: 'tenthMarksheet', label: '10th Marksheet' },
            { key: 'twelfthMarksheet', label: '12th Marksheet' },
            { key: 'ugDegree', label: 'UG Degree Certificate' },
            { key: 'pgDegree', label: 'PG Degree Certificate' },
            { key: 'phdDegree', label: 'PhD Degree Certificate' },
            { key: 'expCerts', label: 'Experience Certificates' },
            { key: 'idProof', label: 'ID Proof' }
        ]
    });

    return sections;
};

const RequestCorrection = ({ applicationId, app, onBack, onSuccess, verification = {} }) => {
    const SECTIONS = getSections(app);
    const [selectedFields, setSelectedFields] = useState({}); // { fieldKey: boolean }
    const [feedbackMap, setFeedbackMap] = useState({}); // { fieldKey: string }
    const [expandedSections, setExpandedSections] = useState({ personal: true });
    const [submitting, setSubmitting] = useState(false);

    // Pre-fill from existing verification data
    const initialized = React.useRef(false);
    useEffect(() => {
        if (!verification || Object.keys(verification).length === 0 || initialized.current) return;

        const newSelected = {};
        const newFeedback = {};
        const newExpanded = {};

        // Helper to find section ID for a field
        const findSectionId = (key) => {
            for (const section of SECTIONS) {
                if (section.fields.some(f => f.key === key)) return section.id;
            }
            return null;
        };

        Object.keys(verification).forEach(key => {
            const v = verification[key];
            if (v && v.status === 'correction') {
                newSelected[key] = true;
                newFeedback[key] = v.remarks || "";

                const secId = findSectionId(key);
                if (secId) newExpanded[secId] = true;
            }
        });

        // Only set if we found something
        if (Object.keys(newSelected).length > 0) {
            setSelectedFields(prev => ({ ...prev, ...newSelected }));
            setFeedbackMap(prev => ({ ...prev, ...newFeedback }));
            setExpandedSections(prev => ({ ...prev, ...newExpanded }));
        }
        initialized.current = true;
    }, [verification]);

    // Helper to map field-level keys (RequestCorrection) to row-level verification keys (AdminApplicationView)
    const getFieldVerification = (fieldKey) => {
        // 1. Direct match (Personal Info, Statements, Documents)
        if (verification[fieldKey]) return verification[fieldKey];

        // 2. Row-level mapping for dynamic tables
        // academics_0_degree -> academic_0
        if (fieldKey.startsWith('academics_')) {
            const rowId = fieldKey.split('_')[1];
            return verification[`academic_${rowId}`] || null;
        }

        // publications_0_title -> publication_0
        if (fieldKey.startsWith('publications_')) {
            const rowId = fieldKey.split('_')[1];
            return verification[`publication_${rowId}`] || null;
        }

        // employment_0_org -> employment_0
        if (fieldKey.startsWith('employment_')) {
            const rowId = fieldKey.split('_')[1];
            return verification[`employment_${rowId}`] || null;
        }

        // research_0_title -> research_0
        if (fieldKey.startsWith('research_')) {
            const rowId = fieldKey.split('_')[1];
            return verification[`research_${rowId}`] || null;
        }

        // referees_0_name -> referee_0
        if (fieldKey.startsWith('referees_')) {
            const rowId = fieldKey.split('_')[1];
            return verification[`referee_${rowId}`] || null;
        }

        return null;
    };

    const toggleSection = (sectionId) => {
        setExpandedSections(prev => ({ ...prev, [sectionId]: !prev[sectionId] }));
    };

    const handleCheckboxChange = (sectionId, fieldKey) => {
        setSelectedFields(prev => ({
            ...prev,
            [fieldKey]: !prev[fieldKey] // Toggle
        }));
        // Auto-expand textarea if checked? Default empty string if not present
        if (!feedbackMap[fieldKey]) {
            setFeedbackMap(prev => ({ ...prev, [fieldKey]: "" }));
        }
    };

    const handleFeedbackChange = (fieldKey, text) => {
        setFeedbackMap(prev => ({ ...prev, [fieldKey]: text }));
    };

    const handleSubmit = async () => {
        // Validate: At least one field selected and has feedback
        const corrections = [];
        const updatedVerification = { ...verification }; // Clone to update

        // Iterate over our defined config to build the payload
        SECTIONS.forEach(section => {
            section.fields.forEach(field => {
                if (selectedFields[field.key]) {
                    const feedback = feedbackMap[field.key] || "Correction required.";
                    corrections.push({
                        sectionName: section.label,
                        fieldName: field.key, // backend needs key to match frontend name
                        feedback: feedback
                    });

                    // Map to row-level key for AdminApplicationView sync
                    let rowKey = field.key;
                    if (field.key.startsWith('academics_')) rowKey = `academic_${field.key.split('_')[1]}`;
                    else if (field.key.startsWith('publications_')) rowKey = `publication_${field.key.split('_')[1]}`;
                    else if (field.key.startsWith('employment_')) rowKey = `employment_${field.key.split('_')[1]}`;
                    else if (field.key.startsWith('research_')) rowKey = `research_${field.key.split('_')[1]}`;
                    else if (field.key.startsWith('referees_')) rowKey = `referee_${field.key.split('_')[1]}`;

                    // Aggregate remarks if multiple fields in one row are selected
                    const existing = updatedVerification[rowKey] || {};
                    const newRemark = existing.remarks && !existing.remarks.includes(feedback)
                        ? `${existing.remarks}; ${feedback}`
                        : feedback;

                    updatedVerification[rowKey] = {
                        ...existing,
                        status: 'correction',
                        remarks: newRemark,
                        timestamp: new Date().toISOString(),
                        adminName: "Admin"
                    };
                }
            });
        });

        if (corrections.length === 0) {
            alert("Please select at least one field and provide feedback.");
            return;
        }

        setSubmitting(true);
        try {
            // 1. Submit Correction Requests
            await axios.post(`${API}/applications/${applicationId}/request-corrections/`, { corrections }, { withCredentials: true });

            // 2. Update Status AND Verification Data
            await axios.put(`${API}/applications/${applicationId}/`, {
                status: 'need_correction',
                verification: updatedVerification
            }, { withCredentials: true });

            alert("Correction Request Sent Successfully!");
            if (onSuccess) onSuccess();
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.error || "Failed to submit correction request.");
        } finally {
            setSubmitting(false);
        }
    };

    // Calculate total selected
    const totalSelected = Object.keys(selectedFields).filter(k => selectedFields[k]).length;

    return (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-white z-3 overflow-auto animate-fade-in">
            {/* Header */}
            <div className="sticky-top bg-white border-bottom shadow-sm px-4 py-3 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-3">
                    <button className="btn btn-light rounded-circle shadow-sm p-2" onClick={onBack}>
                        <FaTimes className="text-secondary" />
                    </button>
                    <h5 className="fw-bold mb-0 text-dark">Request Correction Needed</h5>
                </div>
                <div>
                    <button
                        className="btn btn-primary px-4 fw-bold rounded-pill shadow-sm"
                        onClick={handleSubmit}
                        disabled={submitting}
                    >
                        {submitting ? "Sending..." : `Submit Request (${totalSelected})`}
                    </button>
                </div>
            </div>

            <div className="container py-5" style={{ maxWidth: "800px" }}>

                <div className="alert alert-info border-info-subtle bg-info-subtle text-info-emphasis rounded-3 mb-4 d-flex align-items-center gap-3">
                    <FaExclamationTriangle className="fs-4" />
                    <div>
                        <strong>Instructions:</strong> Select the fields that involve <strong>Correction Needed</strong>. Provide specific feedback for each selected field so the applicant knows exactly what to fix.
                    </div>
                </div>

                {SECTIONS.map(section => (
                    <div key={section.id} className="card border-0 shadow-sm mb-3 rounded-4 overflow-hidden">
                        <div
                            className="card-header bg-white p-3 border-bottom-0 d-flex justify-content-between align-items-center cursor-pointer"
                            onClick={() => toggleSection(section.id)}
                            style={{ cursor: 'pointer' }}
                        >
                            <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                                {section.label}
                                {/* Show badge if items selected in this section */}
                                {section.fields.some(f => selectedFields[f.key]) && (
                                    <span className="badge bg-warning text-dark rounded-pill" style={{ fontSize: '0.7rem' }}>
                                        {section.fields.filter(f => selectedFields[f.key]).length} for Correction Needed
                                    </span>
                                )}
                            </h6>
                            {expandedSections[section.id] ? <FaChevronUp className="text-secondary" /> : <FaChevronDown className="text-secondary" />}
                        </div>

                        {expandedSections[section.id] && (
                            <div className="card-body bg-light border-top p-0">
                                {section.fields.map(field => {
                                    const isSelected = selectedFields[field.key];
                                    const vStatus = getFieldVerification(field.key);
                                    const isMatched = vStatus?.status === 'match';

                                    return (
                                        <div key={field.key} className={`p-3 border-bottom transition-all ${isSelected ? 'bg-warning-subtle' : isMatched ? 'bg-success-subtle bg-opacity-10' : 'bg-transparent'}`}>
                                            <div className="d-flex align-items-start gap-3">
                                                <div className="pt-1">
                                                    <input
                                                        type="checkbox"
                                                        className="form-check-input fs-5 border-secondary"
                                                        style={{ cursor: isMatched ? 'not-allowed' : 'pointer' }}
                                                        checked={!!isSelected}
                                                        onChange={() => !isMatched && handleCheckboxChange(section.id, field.key)}
                                                        disabled={isMatched}
                                                    />
                                                </div>
                                                <div className="flex-grow-1">
                                                    <div className="d-flex align-items-center gap-2 mb-1">
                                                        <label
                                                            className={`fw-medium cursor-pointer mb-0 ${isSelected ? 'text-dark' : isMatched ? 'text-success' : 'text-secondary'}`}
                                                            onClick={() => !isMatched && handleCheckboxChange(section.id, field.key)}
                                                        >
                                                            {field.label}
                                                        </label>
                                                        {isMatched && (
                                                            <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle rounded-pill" style={{ fontSize: '0.65rem' }}>
                                                                <FaCheckCircle className="me-1" /> Verified & Matched
                                                            </span>
                                                        )}
                                                    </div>

                                                    {isSelected && (
                                                        <div className="mt-2 animate-slide-down">
                                                            <textarea
                                                                className="form-control bg-white border-warning-subtle shadow-sm"
                                                                rows="2"
                                                                placeholder={`Enter feedback for ${field.label}...`}
                                                                value={feedbackMap[field.key] || ""}
                                                                onChange={(e) => handleFeedbackChange(field.key, e.target.value)}
                                                                autoFocus
                                                            ></textarea>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ))}

                <div className="d-flex justify-content-end mt-4 px-2">
                    <button className="btn btn-outline-secondary px-4 me-2 rounded-pill fw-medium" onClick={onBack}>Cancel</button>
                    <button
                        className="btn btn-primary px-5 fw-bold rounded-pill shadow-lg"
                        onClick={handleSubmit}
                        disabled={submitting}
                    >
                        {submitting ? "Processing..." : "Submit Correction Request"}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default RequestCorrection;

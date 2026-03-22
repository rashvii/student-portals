import React, { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000/api/applications';

const NeedsCorrectionModal = ({ application, onClose, onSuccess }) => {
    const [selectedFields, setSelectedFields] = useState({});
    const [remarks, setRemarks] = useState({});
    const [loading, setLoading] = useState(false);

    // Dynamically extract all correctable fields from the application
    const correctableFields = React.useMemo(() => {
        if (!application) return [];

        const fields = [];

        // Basic fields
        if (application.full_name) fields.push({ name: 'full_name', label: 'Full Name' });
        if (application.email) fields.push({ name: 'email', label: 'Email Address' });
        if (application.mobile) fields.push({ name: 'mobile', label: 'Mobile Number' });

        // Add any other fields that exist in the application
        // This makes it work with real application structure

        return fields;
    }, [application]);

    const handleFieldToggle = (fieldName) => {
        setSelectedFields(prev => ({
            ...prev,
            [fieldName]: !prev[fieldName]
        }));

        // Clear remark if unchecking
        if (selectedFields[fieldName]) {
            const newRemarks = { ...remarks };
            delete newRemarks[fieldName];
            setRemarks(newRemarks);
        }
    };

    const handleRemarkChange = (fieldName, value) => {
        setRemarks(prev => ({
            ...prev,
            [fieldName]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Build corrections array
        const corrections = Object.keys(selectedFields)
            .filter(field => selectedFields[field] && remarks[field])
            .map(field => ({
                field: field,
                remark: remarks[field]
            }));

        if (corrections.length === 0) {
            alert('Please select at least one field and add a remark');
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API}/${application.id}/request-corrections/`, {
                corrections
            });

            alert(`${corrections.length} correction(s) requested successfully!`);
            onSuccess();
            onClose();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to request corrections');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{ zIndex: 2100, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
            <div className="card border-0 shadow-lg rounded-4 w-100 mx-3" style={{ maxWidth: 700, maxHeight: '90vh', overflowY: 'auto' }}>

                {/* Header */}
                <div className="card-header bg-warning text-dark p-4 border-0 d-flex justify-content-between align-items-center">
                    <div>
                        <h5 className="fw-bold mb-1">Request Corrections</h5>
                        <small className="opacity-75">{application.full_name} - {application.email}</small>
                    </div>
                    <button className="btn-close shadow-none" onClick={onClose}></button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} noValidate>
                    <div className="card-body p-4">
                        <div className="alert alert-info mb-4">
                            <strong>Instructions:</strong> Select the fields that need correction and provide specific feedback for each field.
                        </div>

                        {/* Field Selection */}
                        <div className="mb-4">
                            <h6 className="fw-bold mb-3">Select Fields for Correction</h6>

                            {correctableFields.map(field => (
                                <div key={field.name} className="mb-3 p-3 border rounded-3" style={{ background: selectedFields[field.name] ? '#fff3cd' : '#f8f9fa' }}>
                                    <div className="form-check mb-2">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            id={`field-${field.name}`}
                                            checked={selectedFields[field.name] || false}
                                            onChange={() => handleFieldToggle(field.name)}
                                        />
                                        <label className="form-check-label fw-bold" htmlFor={`field-${field.name}`}>
                                            {field.label}
                                        </label>
                                    </div>

                                    {selectedFields[field.name] && (
                                        <div className="mt-2">
                                            <label className="form-label small text-secondary fw-bold">ADMIN REMARK *</label>
                                            <textarea
                                                className="form-control"
                                                rows="2"
                                                placeholder={`Explain what needs to be corrected in ${field.label}...`}
                                                value={remarks[field.name] || ''}
                                                onChange={(e) => handleRemarkChange(field.name, e.target.value)}
                                                required={selectedFields[field.name]}
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Preview */}
                        {Object.keys(selectedFields).filter(f => selectedFields[f]).length > 0 && (
                            <div className="alert alert-warning">
                                <strong>Preview:</strong> {Object.keys(selectedFields).filter(f => selectedFields[f]).length} field(s) will be marked for correction
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="card-footer bg-light p-4 border-0 d-flex gap-2">
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-warning flex-grow-1 py-3 fw-bold rounded-3"
                        >
                            {loading ? 'Requesting Corrections...' : 'Request Corrections'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-light px-4 fw-bold rounded-3"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default NeedsCorrectionModal;

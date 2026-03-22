import React, { useState } from 'react';
import axios from 'axios';
import { FaCloudUploadAlt, FaFilePdf, FaCheckCircle, FaSpinner, FaExclamationCircle } from 'react-icons/fa';

const FileUploadZone = ({ label, id, onFileChange, isUploaded, correction, verificationStatus, verificationData, disabled = false, error }) => {
  const [fileName, setFileName] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const handleFile = async (e) => {
    if (disabled) return;
    const file = e.target.files[0];
    if (file) {
      setIsUploading(true);
      setFileName(file.name);
      // We pass a callback to reset loading state once the parent is done
      await onFileChange(id, file);
      setIsUploading(false);
    }
  };

  const showSuccess = isUploaded || fileName;

  // Determine Visual State
  let borderColor = '#cbd5e0';
  let bgClass = 'bg-white';

  if (error) {
    borderColor = 'red';
    bgClass = 'bg-danger-subtle border-danger';
  } else if (correction) {
    borderColor = 'red';
    bgClass = 'correction-highlight';
  } else if (verificationStatus === 'match') {
    borderColor = '#198754';
    bgClass = 'bg-success-subtle border-success';
  } else if (showSuccess) {
    borderColor = '#28a745';
    bgClass = 'bg-light border-success';
  } else if (disabled) {
    bgClass = 'field-locked';
  }

  const opacity = disabled ? 0.6 : 1;
  const cursor = disabled ? 'not-allowed' : 'pointer';

  return (
    <div className="col-md-6 mb-3">
      <label className="small fw-bold mb-1 text-secondary">{label}</label>
      <div className={`upload-zone p-4 border rounded text-center transition-all ${bgClass}`}
        style={{ border: `2px ${correction || verificationStatus === 'match' ? 'solid' : (showSuccess ? 'solid' : 'dashed')} ${borderColor}`, opacity }}>
        <input
          type="file"
          id={id}
          className="d-none"
          accept=".pdf"
          onChange={handleFile}
          disabled={disabled}
        />
        <label htmlFor={id} className="mb-0 w-100" style={{ cursor }}>
          {isUploading ? (
            <div className="animate-pulse">
              <FaSpinner className="text-primary fs-2 mb-2 fa-spin" />
              <p className="small mb-0 fw-bold text-primary">Uploading document...</p>
            </div>
          ) : (
            <div className="animate-fade-in position-relative">
              {error && (
                <div className="position-absolute top-0 end-0 p-2 text-danger">
                  <FaExclamationCircle size={20} />
                </div>
              )}
              {verificationStatus === 'match' ? (
                <>
                  <FaCheckCircle className="text-success fs-2 mb-2" />
                  <p className="small mb-0 fw-bold text-success">
                    {verificationData?.resubmitted ? 'updated' : 'Verified & Matched'}
                  </p>
                </>
              ) : showSuccess ? (
                <>
                  <FaCheckCircle className="text-success fs-2 mb-2" />
                  <p className="small mb-0 fw-bold text-dark text-truncate px-2">{fileName || "Document Linked"}</p>
                  <span className="badge bg-success small mt-1">Uploaded Successfully</span>
                </>
              ) : (
                <div>
                  <FaCloudUploadAlt className="text-primary fs-2 mb-2" />
                  <p className="small mb-1 fw-bold text-primary">Click to upload PDF</p>
                  <p className="text-muted" style={{ fontSize: '0.7rem' }}>Max size: 5MB</p>
                </div>
              )}
            </div>
          )}
        </label>
      </div>
      {error && error !== 'Required.' && error !== 'Required' && !error.startsWith('This field is required') && (
        <div className="text-danger small mt-1 d-flex align-items-center gap-1 animate-slide-down fw-bold">
          <FaExclamationCircle /> {error}
        </div>
      )}
      {correction && (
        <div className="correction-message mt-1 d-flex align-items-center gap-1 animate-slide-down text-start text-warning fw-bold">
          <FaExclamationCircle /> {correction}
        </div>
      )}
    </div>
  );
};

const Documents = ({ onFileUpload, formData = {}, corrections = {}, verification = {}, isCorrectionMode = false, isReadOnly = false, errors = {} }) => {

  const docs = [
    { label: "10th Class Marksheet", id: "tenthMarksheet" },
    { label: "12th Class Marksheet", id: "twelfthMarksheet" },
    { label: "UG Degree & Consolidated Marksheet", id: "ugDegree" },
    { label: "PG Degree & Consolidated Marksheet", id: "pgDegree" },
    { label: "PhD Degree / Provisional Certificate", id: "phdDegree" },
    { label: "Updated Curriculum Vitae (CV)", id: "cv" },
    { label: "Experience Certificates", id: "expCerts" },
    { label: "Identity Proof (Aadhar/Passport)", id: "idProof" }
  ];

  const isFieldDisabled = (fieldName) => {
    if (isCorrectionMode) return !corrections[fieldName];
    return isReadOnly;
  };

  return (
    <div className="animate-fade-in">
      <div className="alert alert-info border-0 shadow-sm d-flex align-items-center mb-4">
        <FaFilePdf className="me-3 fs-4" />
        <small>Please upload all supporting documents in <strong>PDF format</strong> only. Ensure the scans are clear and readable.</small>
      </div>

      {corrections['documents_all'] && (
        <div className="alert alert-danger py-2 px-3 mb-3 small d-flex align-items-center gap-2">
          <FaExclamationCircle /> {corrections['documents_all']}
        </div>
      )}

      <div className="row g-3">
        {docs.map(doc => (
          <FileUploadZone
            key={doc.id}
            label={doc.label}
            id={doc.id}
            onFileChange={onFileUpload}
            isUploaded={!!formData[doc.id]}
            correction={corrections[doc.id]}
            verificationStatus={verification[doc.id]?.status}
            verificationData={verification[doc.id]}
            disabled={isFieldDisabled(doc.id)}
            error={errors[doc.id]}
          />
        ))}
      </div>

      <div className="mt-4 p-3 bg-light rounded border-start border-4 border-warning">
        <p className="small text-muted mb-0">
          <strong>Note:</strong> If you have multiple certificates for a category (e.g., Experience), please combine them into a single PDF before uploading.
        </p>
      </div>
    </div>
  );
};
export default Documents;
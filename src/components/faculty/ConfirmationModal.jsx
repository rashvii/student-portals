import React, { useState } from 'react';

const ConfirmationModal = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = "Confirm",
    cancelText = "Cancel",
    type = "primary",  // primary, danger, warning, success
    showInput = false,
    inputPlaceholder = "",
    inputValue = "",
    onInputChange = () => { }
}) => {
    if (!isOpen) return null;

    const getThemeColor = () => {
        switch (type) {
            case 'danger': return 'danger';
            case 'warning': return 'warning';
            case 'success': return 'success';
            default: return 'primary';
        }
    };

    const theme = getThemeColor();

    return (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center animate-fade-in"
            style={{ zIndex: 9999, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>

            <div className="card border-0 shadow-lg rounded-4 overflow-hidden animate-slide-up" style={{ width: 450, maxWidth: '90%' }}>
                <div className={`card-header bg-${theme} text-white p-4 border-0`}>
                    <h5 className="fw-bold mb-0">{title}</h5>
                </div>

                <div className="card-body p-4">
                    <p className="fs-6 text-secondary mb-4">{message}</p>

                    {showInput && (
                        <div className="mb-4">
                            <textarea
                                className={`form-control bg-light `}
                                rows="3"
                                placeholder={inputPlaceholder}
                                value={inputValue}
                                onChange={(e) => onInputChange(e.target.value)}
                                autoFocus
                            ></textarea>
                            {type === 'danger' && !inputValue.trim() && (
                                <small className="text-danger mt-1 d-block">Reason is required to proceed.</small>
                            )}
                        </div>
                    )}

                    <div className="d-flex justify-content-end gap-2">
                        <button className="btn btn-light px-4 fw-bold rounded-pill" onClick={onClose}>
                            {cancelText}
                        </button>
                        <button
                            className={`btn btn-${theme} px-4 fw-bold rounded-pill shadow-sm`}
                            onClick={onConfirm}
                            disabled={showInput && !inputValue.trim()}
                        >
                            {confirmText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ConfirmationModal;

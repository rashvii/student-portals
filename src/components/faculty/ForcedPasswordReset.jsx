import React, { useState } from 'react';
import axios from 'axios';
import { FaLock, FaCheckCircle, FaExclamationTriangle, FaExclamationCircle } from 'react-icons/fa';

const ForcedPasswordReset = ({ email, onComplete }) => {
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const API_BASE = "http://localhost:8000/api";

    const handleReset = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        if (!newPassword || !confirmPassword) return;
        setError("");

        if (newPassword.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_BASE}/forced-password-reset/`, {
                email: email,
                new_password: newPassword
            });
            setSuccess(true);
            setTimeout(() => {
                onComplete();
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || "Reset failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="d-flex align-items-center justify-content-center vh-100 bg-light">
            <div className="card shadow-lg border-0 rounded-4" style={{ width: 400 }}>
                <div className="card-body p-5">
                    <div className="text-center mb-4">
                        <div className="bg-primary-subtle d-inline-flex p-3 rounded-circle text-primary mb-3">
                            <FaLock size={30} />
                        </div>
                        <h4 className="fw-bold">Security Update</h4>
                        <p className="text-muted small">This is your first login. Please set a new secure password to activate your account.</p>
                    </div>

                    {error && (
                        <div className="alert alert-danger small d-flex align-items-center gap-2">
                            <FaExclamationTriangle /> {error}
                        </div>
                    )}

                    {success ? (
                        <div className="text-center animate-fade-in">
                            <FaCheckCircle className="text-success mb-3" size={50} />
                            <h5 className="fw-bold">Success!</h5>
                            <p className="text-muted small">Password updated. Redirecting to portal...</p>
                        </div>
                    ) : (
                        <form onSubmit={handleReset} noValidate>
                            <div className="mb-3">
                                <label className="form-label small fw-bold">New Password</label>
                                <div className="input-group">
                                    <input
                                        type="password"
                                        className={`form-control rounded-3 shadow-none ${submitted && !newPassword ? 'border-end-0' : ''}`}
                                        placeholder="Min 8 characters"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        required
                                        style={{ borderRadius: submitted && !newPassword ? '12px 0 0 12px' : '12px' }}
                                    />
                                    {submitted && !newPassword && (
                                        <span className="input-group-text bg-white border-start-0 pe-3 text-danger" style={{ borderRadius: '0 12px 12px 0' }}>
                                            <FaExclamationCircle />
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="mb-4">
                                <label className="form-label small fw-bold">Confirm Password</label>
                                <div className="input-group">
                                    <input
                                        type="password"
                                        className={`form-control rounded-3 shadow-none ${submitted && !confirmPassword ? 'border-end-0' : ''}`}
                                        placeholder="Repeat new password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        style={{ borderRadius: submitted && !confirmPassword ? '12px 0 0 12px' : '12px' }}
                                    />
                                    {submitted && !confirmPassword && (
                                        <span className="input-group-text bg-white border-start-0 pe-3 text-danger" style={{ borderRadius: '0 12px 12px 0' }}>
                                            <FaExclamationCircle />
                                        </span>
                                    )}
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary w-100 py-3 fw-bold rounded-3 shadow-sm"
                                disabled={loading}
                            >
                                {loading ? "Updating..." : "Activate Account"}
                            </button>
                        </form>
                    )}

                    <div className="mt-4 text-center">
                        <small className="text-muted">Logged in as {email}</small>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForcedPasswordReset;

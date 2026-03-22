import React, { useEffect, useState } from "react";
import { AlertCircle, X, XCircle } from "lucide-react";

/**
 * ValidationToast — slides in from the top when required fields are missing.
 * Props:
 *   fields   : string[] — list of field labels that are empty
 *   onClose  : () => void
 */
export default function ValidationToast({ fields = [], onClose }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        requestAnimationFrame(() => setVisible(true));
        const t = setTimeout(() => {
            setVisible(false);
            setTimeout(onClose, 400);
        }, 6000);
        return () => clearTimeout(t);
    }, []);

    const handleClose = () => {
        setVisible(false);
        setTimeout(onClose, 400);
    };

    return (
        <div
            className="fixed top-5 left-1/2 z-50 transition-all duration-400 ease-out"
            style={{
                transform: `translateX(-50%) translateY(${visible ? "0" : "-120px"})`,
                opacity: visible ? 1 : 0,
                minWidth: "340px",
                maxWidth: "520px",
                width: "max-content",
            }}
        >
            <div
                className="rounded-2xl shadow-2xl overflow-hidden border border-red-100"
                style={{
                    background: "linear-gradient(135deg, #fff5f5 0%, #fff 60%)",
                }}
            >
                {/* red top accent bar */}
                <div className="h-1.5 bg-gradient-to-r from-red-500 to-rose-600" />

                <div className="p-4 flex items-start gap-3">
                    {/* Icon */}
                    <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                        <XCircle className="w-6 h-6 text-red-600" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 text-sm leading-snug">
                            ❌ We can't submit yet!
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5 mb-2">
                            Please fill in the following required fields:
                        </p>

                        {fields.length > 0 && (
                            <ul className="space-y-1">
                                {fields.map((f, i) => (
                                    <li
                                        key={i}
                                        className="flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1"
                                    >
                                        <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                        Your <span className="text-red-900">{f}</span> is not filled
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Close button */}
                    <button
                        onClick={handleClose}
                        className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-red-100 transition-colors shrink-0 mt-0.5"
                    >
                        <X className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                </div>

                {/* countdown bar */}
                <div className="h-0.5 bg-red-100">
                    <div
                        className="h-full bg-gradient-to-r from-red-400 to-rose-500"
                        style={{
                            animation: "shrink-bar 6s linear forwards",
                        }}
                    />
                </div>
            </div>

            <style>{`
                @keyframes shrink-bar {
                    from { width: 100%; }
                    to   { width: 0%; }
                }
            `}</style>
        </div>
    );
}

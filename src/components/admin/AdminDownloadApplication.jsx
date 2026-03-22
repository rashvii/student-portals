import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { Loader2, Download, Search, AlertCircle, FileText } from "lucide-react";

const apiBase = `http://${window.location.hostname}:8000`;

export default function AdminDownloadApplication() {
    const { user } = useAuth();
    const [applications, setApplications] = useState([]);
    const [filteredApplications, setFilteredApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [downloadingId, setDownloadingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [activeTab, setActiveTab] = useState("students");

    const fetchApplications = async () => {
        setLoading(true);
        setError(null);
        try {
            const endpoint = activeTab === "students" ? "/api/applications/" : "/api/faculty-profiles/";
            const res = await fetch(`${apiBase}${endpoint}`, {
                headers: { 'Authorization': `Token ${user.token}` }
            });
            if (!res.ok) throw new Error("Failed to load applications");
            const data = await res.json();

            // Filter out drafts or incomplete applications
            const validApps = Array.isArray(data) ? data.filter(app => {
                if (activeTab === "faculty") return app.is_submitted === true || app.status !== 'draft';
                return app.status !== 'draft';
            }) : [];

            setApplications(validApps);
            setFilteredApplications(validApps);
        } catch (e) {
            setError(e.message || "Failed to load applications");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApplications();
    }, [activeTab]);

    useEffect(() => {
        if (!searchTerm) {
            setFilteredApplications(applications);
            return;
        }
        const lowerTerm = searchTerm.toLowerCase();
        const filtered = applications.filter(app => {
            if (activeTab === "students") {
                return (app.studentDetails?.fullName?.toLowerCase() || "").includes(lowerTerm) ||
                    (app.admission?.usn?.toLowerCase() || "").includes(lowerTerm) ||
                    (app.studentDetails?.email?.toLowerCase() || "").includes(lowerTerm);
            } else {
                return (app.form_data?.fullName?.toLowerCase() || app.full_name?.toLowerCase() || "").includes(lowerTerm) ||
                    (app.application_no?.toLowerCase() || "").includes(lowerTerm) ||
                    (app.email?.toLowerCase() || "").includes(lowerTerm);
            }
        });
        setFilteredApplications(filtered);
    }, [searchTerm, applications]);

    const handleDownloadPDF = async (appId, applicantName) => {
        try {
            setDownloadingId(appId);
            const endpoint = activeTab === "students"
                ? `/api/applications/${appId}/pdf/`
                : `/api/faculty-profiles/${appId}/pdf/`;
            const response = await fetch(`${apiBase}${endpoint}`, {
                headers: { 'Authorization': `Token ${user.token}` }
            });

            if (!response.ok) throw new Error("Failed to download PDF");

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;

            // Try to extract filename from header
            const contentDisposition = response.headers.get('content-disposition');
            let filename = `Application_${applicantName || appId}.pdf`;
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                if (filenameMatch && filenameMatch.length === 2)
                    filename = filenameMatch[1];
            }

            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error("Failed to download PDF", error);
            alert("Failed to download application PDF. Please try again.");
        } finally {
            setDownloadingId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16">
                <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Download Applications</h2>
                    <p className="text-gray-500">Search and download application PDFs</p>
                </div>

                {/* Tabs */}
                <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
                    <button
                        onClick={() => setActiveTab("students")}
                        className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === "students"
                            ? "bg-white text-indigo-700 shadow flex-1 sm:flex-none"
                            : "text-gray-600 hover:text-gray-900 flex-1 sm:flex-none"
                            }`}
                    >
                        Student Applications
                    </button>
                    <button
                        onClick={() => setActiveTab("faculty")}
                        className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === "faculty"
                            ? "bg-white text-indigo-700 shadow flex-1 sm:flex-none"
                            : "text-gray-600 hover:text-gray-900 flex-1 sm:flex-none"
                            }`}
                    >
                        Faculty Applications
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow border border-gray-200">
                {/* Search Bar */}
                <div className="p-4 border-b border-gray-100 flex items-center gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by Name, USN, or Email..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="text-sm text-gray-500">
                        Showing {filteredApplications.length} records
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-3 text-sm font-semibold text-gray-700">{activeTab === 'students' ? 'Student Name' : 'Faculty Name'}</th>
                                <th className="px-6 py-3 text-sm font-semibold text-gray-700">{activeTab === 'students' ? 'USN / Reg No' : 'Application No'}</th>
                                <th className="px-6 py-3 text-sm font-semibold text-gray-700">{activeTab === 'students' ? 'Course & Branch' : 'Role / Dept'}</th>
                                <th className="px-6 py-3 text-sm font-semibold text-gray-700">Status</th>
                                <th className="px-6 py-3 text-sm font-semibold text-gray-700 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredApplications.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center gap-2">
                                            <FileText className="w-8 h-8 text-gray-300" />
                                            <p>No applications found matching your search.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredApplications.map((app) => (
                                    <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900">
                                                {activeTab === 'students'
                                                    ? (app.studentDetails?.fullName || "—")
                                                    : (app.form_data?.fullName || app.full_name || "—")}
                                            </div>
                                            <div className="text-sm text-gray-500">
                                                {activeTab === 'students' ? app.studentDetails?.email : app.email}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-mono text-sm text-gray-600">
                                            {activeTab === 'students' ? (app.admission?.usn || "—") : (app.application_no || "—")}
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {activeTab === 'students' ? (
                                                <>
                                                    <div>{app.admission?.course || "—"}</div>
                                                    <div className="text-sm text-gray-500">{app.admission?.branch}</div>
                                                </>
                                            ) : (
                                                <>
                                                    <div>Faculty</div>
                                                    <div className="text-sm text-gray-500">{app.form_data?.specialization || "—"}</div>
                                                </>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                          ${app.status === 'approved' ? 'bg-green-100 text-green-800' :
                                                        app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                                            'bg-blue-100 text-blue-800'}`}
                                            >
                                                {app.status === 'rejected' ? 'Correction Needed' :
                                                    (app.status === 'correction_submitted' || app.status === 'pending' || !app.status) ? 'Pending Review' :
                                                        app.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => handleDownloadPDF(app.id, activeTab === 'students' ? app.studentDetails?.fullName : (app.form_data?.fullName || app.full_name))}
                                                disabled={downloadingId === app.id}
                                                className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 hover:text-indigo-600 transition-colors shadow-sm disabled:opacity-50"
                                            >
                                                {downloadingId === app.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <Download className="w-4 h-4" />
                                                )}
                                                {downloadingId === app.id ? "Downloading..." : "Download"}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

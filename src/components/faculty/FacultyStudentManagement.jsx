import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
    Users, Search, Edit3, Save,
    X, ChevronRight, GraduationCap,
    BookOpen, Award, CheckCircle2
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export default function FacultyStudentManagement() {
    const { user } = useAuth();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [editingStudent, setEditingStudent] = useState(null); // student object
    const [academicData, setAcademicData] = useState({}); // local form state

    const fetchStudents = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/applications/`, {
                headers: { 'Authorization': `Token ${user.token}` }
            });
            const data = await res.json();
            setStudents(data);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    useEffect(() => {
        fetchStudents();
    }, []);

    const handleEdit = (student) => {
        setEditingStudent(student);
        setAcademicData(student.academic_records || {
            attendance: "0",
            marks: {
                theory: "0",
                practical: "0"
            },
            remarks: ""
        });
    };

    const handleSave = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/applications/${editingStudent.id}/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Token ${user.token}`
                },
                body: JSON.stringify({ academic_records: academicData })
            });
            if (res.ok) {
                setEditingStudent(null);
                fetchStudents();
            }
        } catch (e) { console.error(e); }
    };

    const filteredStudents = students.filter(s =>
        s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        s.email?.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) return <div className="p-8 text-center text-slate-400 font-bold">Loading Assigned Students...</div>;

    return (
        <div className="space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900">Assigned Students</h2>
                    <p className="text-sm text-slate-500 font-medium">Manage academic performance and attendance</p>
                </div>
                <div className="relative w-full md:w-80">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search your students..."
                        className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all font-medium"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStudents.length === 0 ? (
                    <div className="col-span-full py-12 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 text-slate-400 font-bold">
                        No students assigned to you yet.
                    </div>
                ) : (
                    filteredStudents.map(student => (
                        <div key={student.id} className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-indigo-50/50 transition-all group">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 text-xl font-black group-hover:scale-110 transition-transform">
                                    {student.full_name?.charAt(0) || "S"}
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-900 leading-tight">{student.full_name}</h3>
                                    <p className="text-xs text-slate-500 font-medium">{student.admission?.course} • {student.admission?.branch}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Attendance</div>
                                    <div className="text-lg font-black text-slate-700">{student.academic_records?.attendance || "0"}%</div>
                                </div>
                                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Marks</div>
                                    <div className="text-lg font-black text-slate-700">
                                        {parseInt(student.academic_records?.marks?.theory || 0) + parseInt(student.academic_records?.marks?.practical || 0)}
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => handleEdit(student)}
                                className="w-full py-3.5 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-lg shadow-slate-200/50 hover:-translate-y-0.5"
                            >
                                <Edit3 size={18} /> Update Records
                            </button>
                        </div>
                    ))
                )}
            </div>

            {/* Update Records Modal */}
            {editingStudent && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setEditingStudent(null)}>
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="p-8 border-b border-slate-50 bg-slate-50/30 flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white">
                                    <GraduationCap size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-900 leading-tight">Update Academic Records</h2>
                                    <p className="text-sm text-slate-500 font-medium">{editingStudent.full_name}</p>
                                </div>
                            </div>
                            <button onClick={() => setEditingStudent(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-8 space-y-6">
                            <div className="space-y-4">
                                <label className="block text-sm font-black text-slate-700 tracking-tight uppercase">Attendance (%)</label>
                                <input
                                    type="number"
                                    max="100" min="0"
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none font-bold text-lg"
                                    value={academicData.attendance}
                                    onChange={e => setAcademicData({ ...academicData, attendance: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <label className="block text-sm font-black text-slate-700 tracking-tight uppercase">Theory Marks</label>
                                    <input
                                        type="number"
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none font-bold text-lg"
                                        value={academicData.marks?.theory}
                                        onChange={e => setAcademicData({
                                            ...academicData,
                                            marks: { ...academicData.marks, theory: e.target.value }
                                        })}
                                    />
                                </div>
                                <div className="space-y-4">
                                    <label className="block text-sm font-black text-slate-700 tracking-tight uppercase">Practical Marks</label>
                                    <input
                                        type="number"
                                        className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none font-bold text-lg"
                                        value={academicData.marks?.practical}
                                        onChange={e => setAcademicData({
                                            ...academicData,
                                            marks: { ...academicData.marks, practical: e.target.value }
                                        })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="block text-sm font-black text-slate-700 tracking-tight uppercase">Faculty Remarks</label>
                                <textarea
                                    className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none font-medium text-slate-600 min-h-[100px]"
                                    placeholder="Enter your observations..."
                                    value={academicData.remarks}
                                    onChange={e => setAcademicData({ ...academicData, remarks: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="p-8 bg-slate-50/50 border-t border-slate-50">
                            <button
                                onClick={handleSave}
                                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
                            >
                                <Save size={22} /> Save Updates
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

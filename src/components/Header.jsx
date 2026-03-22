import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Search, User, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Header = ({ onMenuClick }) => {
    const location = useLocation();
    const { user } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    const getPageTitle = () => {
        const path = location.pathname;
        const titles = {
            '/': 'Student Details',
            '/admission': 'Admission Information',
            '/education': 'Education History',
            '/activities': 'Activities & Achievements',
            '/submit': 'Submit Application',
            '/student-details': 'Student Details',
            '/my-application': 'Track Application',
        };
        return titles[path] || 'Dashboard';
    };

    const fetchNotifications = async () => {
        if (!user?.token) return;
        try {
            const apiHost = window.location.hostname;
            const res = await fetch(`http://${apiHost}:8000/api/notifications/`, {
                headers: { 'Authorization': `Token ${user.token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setNotifications(data);
                const unread = data.filter(n => !n.is_read).length;
                setUnreadCount(unread);
            }
        } catch (err) {
            console.error("Failed to fetch notifications", err);
        }
    };

    const markAsRead = async () => {
        if (unreadCount === 0 || !user?.token) return;
        try {
            const apiHost = window.location.hostname;
            await fetch(`http://${apiHost}:8000/api/notifications/mark_all_read/`, {
                method: 'POST',
                headers: { 'Authorization': `Token ${user.token}` }
            });
            // Update local state
            setNotifications(notifications.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
        } catch (err) {
            console.error("Failed to mark read", err);
        }
    };

    const handleBellClick = () => {
        if (!showNotifications) {
            // Opening
            markAsRead();
        }
        setShowNotifications(!showNotifications);
    };

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, [user?.token]);

    return (
        <header className="bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.02)] sticky top-0 z-10">
            <div className="px-8 py-4">
                <div className="flex items-center justify-between">
                    {/* Left Section */}
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onMenuClick}
                            className="lg:hidden p-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <Menu className="w-6 h-6 text-slate-600" />
                        </button>
                        <div>
                            <h2 className="text-[22px] font-extrabold text-slate-900 tracking-tight">{getPageTitle()}</h2>
                            <p className="text-[13px] font-medium text-slate-500 mt-0.5">Manage your student information</p>
                        </div>
                    </div>

                    {/* Right Section */}
                    <div className="flex items-center gap-5">
                        {/* Search */}
                        <div className="hidden md:flex items-center gap-2 bg-slate-100/70 border border-slate-200/60 px-4 py-2.5 rounded-xl hover:bg-white hover:border-indigo-300 hover:shadow-[0_0_12px_rgba(99,102,241,0.1)] transition-all group">
                            <Search className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                            <input
                                type="text"
                                placeholder="Search everything..."
                                className="bg-transparent border-none outline-none text-[13.5px] font-medium text-slate-700 placeholder-slate-400 w-56 tracking-wide"
                            />
                        </div>

                        {/* Notifications */}
                        <div className="relative">
                            <button
                                onClick={handleBellClick}
                                className="relative p-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl transition-all"
                            >
                                <Bell className="w-[18px] h-[18px] text-slate-600" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)] rounded-full animate-pulse"></span>
                                )}
                            </button>

                            {/* Dropdown */}
                            {showNotifications && (
                                <div className="absolute right-0 mt-3 w-80 bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                        <h3 className="font-bold text-[14px] text-slate-800 tracking-wide">Notifications</h3>
                                        <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                            <X className="w-[18px] h-[18px]" />
                                        </button>
                                    </div>
                                    <div className="max-h-96 overflow-y-auto custom-scrollbar">
                                        {notifications.length === 0 ? (
                                            <div className="p-6 text-center text-slate-500 text-[13px] font-medium">You have no new notifications</div>
                                        ) : (
                                            notifications.map(notif => (
                                                <div key={notif.id} className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors ${!notif.is_read ? 'bg-indigo-50/40' : ''}`}>
                                                    <p className="text-[14px] font-semibold text-slate-800">{notif.title}</p>
                                                    <p className="text-[13px] font-medium text-slate-500 mt-1 leading-relaxed">{notif.message}</p>
                                                    <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mt-2 text-right">
                                                        {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* User Profile */}
                        <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
                            <div className="hidden md:block text-right">
                                <p className="text-[14px] font-bold tracking-tight text-slate-900">{user?.username || "Student"}</p>
                                <p className="text-[11px] uppercase tracking-wider font-bold text-indigo-500 mt-0.5">Student</p>
                            </div>
                            <div className="w-10 h-10 bg-gradient-to-tr from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-500/20 cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                                <User className="w-[18px] h-[18px] text-white" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};
export default Header;

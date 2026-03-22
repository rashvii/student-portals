import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Bell, X, Zap, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PAGE_META = {
  '/admin': { title: 'Dashboard', subtitle: 'Overview & real-time analytics' },
  '/admin/applications': { title: 'Student Applications', subtitle: 'Review and process student applications' },
  '/admin/faculty-applications': { title: 'Faculty Applications', subtitle: 'Review faculty portal submissions' },
  '/admin/invitations': { title: 'Invite Students', subtitle: 'Send invitations to new students' },
  '/admin/invite-faculty': { title: 'Invite Faculty', subtitle: 'Onboard new faculty members' },
  '/admin/download': { title: 'Downloads', subtitle: 'Export and download reports' },
  '/admin/reports': { title: 'Reports', subtitle: 'Analytics and insights' },
};

function LiveClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '6px 12px',
      background: 'rgba(99,102,241,0.12)',
      borderRadius: 10,
      border: '1px solid rgba(99,102,241,0.2)',
    }}>
      <Clock size={13} style={{ color: '#818cf8' }} />
      <span style={{ fontSize: 13, fontWeight: 700, color: '#4f46e5', letterSpacing: '-0.3px', fontFamily: 'monospace' }}>
        {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
    </div>
  );
}

export default function AdminHeader({ onMenuClick }) {
  const { user } = useAuth();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const getPageMeta = () => {
    // Match exact path first, then prefix
    if (PAGE_META[location.pathname]) return PAGE_META[location.pathname];
    const match = Object.keys(PAGE_META)
      .filter(p => p !== '/admin')
      .find(p => location.pathname.startsWith(p));
    return match ? PAGE_META[match] : { title: 'Admin Portal', subtitle: 'Manage your institution' };
  };

  const { title, subtitle } = getPageMeta();

  const fetchNotifications = async () => {
    if (!user?.token) return;
    try {
      const res = await fetch(`http://${window.location.hostname}:8000/api/notifications/`, {
        headers: { 'Authorization': `Token ${user.token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
        setUnreadCount(data.filter(n => !n.is_read).length);
      }
    } catch { }
  };

  useEffect(() => {
    fetchNotifications();
    const t = setInterval(fetchNotifications, 10000);
    return () => clearInterval(t);
  }, [user?.token]);

  const initials = (user?.name || user?.email || 'A').slice(0, 2).toUpperCase();

  return (
    <header style={{
      background: 'rgba(255,255,255,0.08)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(255,255,255,0.1)',
      padding: '0 24px',
      height: 72,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 30,
      flexShrink: 0,
    }}>
      {/* Left: Mobile hamburger + Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button
          onClick={onMenuClick}
          className="lg:hidden"
          style={{
            padding: 8, borderRadius: 10, border: 'none', cursor: 'pointer',
            background: 'rgba(255,255,255,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Menu size={20} style={{ color: '#c7d2fe' }} />
        </button>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{
              fontSize: 20, fontWeight: 800, color: '#fff',
              letterSpacing: '-0.4px', fontFamily: 'Inter, sans-serif', margin: 0,
            }}>
              {title}
            </h1>
            {/* Live indicator */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 5,
              background: 'rgba(99,102,241,0.25)',
              border: '1px solid rgba(99,102,241,0.4)',
              borderRadius: 99, padding: '2px 8px',
            }}>
              <span className="admin-live-dot" />
              <span style={{ fontSize: 10, fontWeight: 800, color: '#a5b4fc', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Live</span>
            </div>
          </div>
          <p style={{ fontSize: 12, color: 'rgba(165,180,252,0.7)', margin: 0, fontWeight: 500, marginTop: 1 }}>
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right: Clock + Notifications + Avatar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Live Clock */}
        <div className="hidden md:flex">
          <LiveClock />
        </div>

        {/* Notification Bell */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            style={{
              position: 'relative', width: 40, height: 40,
              borderRadius: 12, border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(255,255,255,0.08)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.2)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
          >
            <Bell size={18} style={{ color: '#c7d2fe' }} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                minWidth: 18, height: 18,
                background: 'linear-gradient(135deg,#f43f5e,#e11d48)',
                color: '#fff', fontSize: 10, fontWeight: 800,
                borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 4px', border: '2px solid #0d1330',
                animation: 'pulseRing 2s ease-out infinite',
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div style={{
              position: 'absolute', right: 0, top: 'calc(100% + 10px)',
              width: 340,
              background: 'rgba(255,255,255,0.98)',
              backdropFilter: 'blur(24px)',
              borderRadius: 20,
              boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
              border: '1px solid rgba(226,232,240,0.8)',
              overflow: 'hidden',
              zIndex: 100,
              animation: 'fadeSlideUp 0.2s ease forwards',
            }}>
              <div style={{
                padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                borderBottom: '1px solid #f1f5f9',
                background: 'linear-gradient(135deg, #eef2ff, #f5f3ff)',
              }}>
                <div>
                  <p style={{ fontWeight: 800, fontSize: 14, color: '#1e1b4b', margin: 0 }}>Notifications</p>
                  {unreadCount > 0 && (
                    <p style={{ fontSize: 11, color: '#6366f1', margin: 0, fontWeight: 600 }}>{unreadCount} unread</p>
                  )}
                </div>
                <button onClick={() => setShowNotifications(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                  <X size={16} style={{ color: '#94a3b8' }} />
                </button>
              </div>
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '32px 20px', textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                    <Bell size={28} style={{ margin: '0 auto 8px', opacity: 0.4, display: 'block' }} />
                    No notifications yet
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} style={{
                      padding: '12px 18px', borderBottom: '1px solid #f8fafc',
                      background: !notif.is_read ? 'rgba(99,102,241,0.04)' : 'transparent',
                      transition: 'background 0.15s',
                      cursor: 'default',
                    }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = !notif.is_read ? 'rgba(99,102,241,0.04)' : 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{
                          width: 8, height: 8, borderRadius: '50%', marginTop: 6, flexShrink: 0,
                          background: !notif.is_read ? '#6366f1' : '#e2e8f0',
                        }} />
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: 0 }}>{notif.title}</p>
                          <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0', lineHeight: 1.4 }}>{notif.message}</p>
                          <p style={{ fontSize: 10, color: '#94a3b8', margin: '4px 0 0', textAlign: 'right' }}>
                            {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 32, background: 'rgba(255,255,255,0.1)' }} />

        {/* Admin Avatar + Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="hidden md:block" style={{ textAlign: 'right' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0', margin: 0 }}>{user?.name || 'Admin'}</p>
            <p style={{ fontSize: 11, color: 'rgba(165,180,252,0.7)', margin: 0, fontWeight: 500 }}>Administrator</p>
          </div>
          <div style={{
            width: 40, height: 40,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 14, color: '#fff',
            boxShadow: '0 4px 12px rgba(99,102,241,0.4)',
            border: '2px solid rgba(255,255,255,0.15)',
          }}>
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
}

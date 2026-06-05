import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { alertsApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import toast from 'react-hot-toast';

const NAV = [
  { section: 'Overview', items: [
    { to: '/dashboard', label: 'Dashboard', icon: '⬡' },
    { to: '/alerts', label: 'Alert Center', icon: '⚡', badge: 'alerts' },
    { to: '/map', label: 'India Map', icon: '◈' },
  ]},
  { section: 'Intelligence', items: [
    { to: '/nlp', label: 'NLP Surveillance', icon: '⟡', badge: 'nlp' },
    { to: '/predictions', label: 'Predictions', icon: '◎', badge: 'pred' },
    { to: '/weather', label: 'Weather Correlation', icon: '◈' },
  ]},
  { section: 'Operations', items: [
    { to: '/cases', label: 'Case Management', icon: '⊕' },
    { to: '/reports', label: 'Reports & Export', icon: '⊞' },
  ]},
  { section: 'Access Control', adminOnly: true, items: [
    { to: '/approvals', label: 'Approvals', icon: '◬' },
  ]},
];

const TICKER_ITEMS = [
  { text: 'Maharashtra: 47 new dengue cases in Pune', color: '#ff3d5a' },
  { text: 'AI model detected early signal: Rajasthan fever spike', color: '#7c83fd' },
  { text: 'Delhi ICMR: Genome sequencing initiated for novel cluster', color: '#ff3d5a' },
  { text: 'Odisha: ACT drugs pre-positioned in Koraput', color: '#ff8c42' },
  { text: 'NLP Alert: 1,842 posts about "fever" in Rajasthan', color: '#7c83fd' },
  { text: 'West Bengal: Boil-water advisory for 3 districts', color: '#ff8c42' },
  { text: 'WHO bulletin: ILI cluster at Delhi airport', color: '#00e5ff' },
  { text: 'System: Prediction model v3.2 retrained', color: '#39ff8f' },
];

export default function Layout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const { on } = useWebSocket(['dashboard', 'alerts', 'nlp', 'predictions']);

  const { data: countData } = useQuery({
    queryKey: ['unread-count'],
    queryFn: alertsApi.unreadCount,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (countData?.count !== undefined) setUnreadCount(countData.count);
  }, [countData]);

  useEffect(() => {
    const off = on('new_alerts', (alerts: any[]) => {
      setUnreadCount(c => c + alerts.length);
      if (alerts.length > 0) {
        const a = alerts[0];
        toast.error(`🚨 ${a.title}`, { duration: 5000 });
      }
    });
    return off;
  }, [on]);

  useEffect(() => {
    const off = on('metrics_update', (data: any) => {
      if (data.unread_alerts !== undefined) setUnreadCount(data.unread_alerts);
    });
    return off;
  }, [on]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gridTemplateRows: '56px 1fr 36px', height: '100vh', maxHeight: '100vh', overflow: 'hidden' }}>
      {/* TOPBAR */}
      <header style={{ gridColumn: '1/-1', background: '#071620', borderBottom: '1px solid rgba(0,229,255,0.08)', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, zIndex: 100 }}>
        <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 18, letterSpacing: '-0.5px', color: '#00e5ff', display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
          <motion.div animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 2, repeat: Infinity }}
            style={{ width: 8, height: 8, background: '#39ff8f', borderRadius: '50%' }} />
          EpiWatch
          <span style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', color: '#4d7d96', letterSpacing: 1, textTransform: 'uppercase', marginLeft: 4, fontWeight: 400 }}>v2.4.1</span>
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(57,255,143,0.08)', border: '1px solid rgba(57,255,143,0.2)', borderRadius: 20, padding: '4px 10px', fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#39ff8f' }}>
          <div className="pulse-dot" />
          LIVE · 847 feeds
        </div>

        <input placeholder="Search states, diseases…" style={{ background: '#0b1e2d', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 6, padding: '6px 12px', fontFamily: 'DM Sans', color: '#e8f4f8', fontSize: 13, width: 220, outline: 'none' }} />

        <motion.div whileHover={{ scale: 1.05 }} style={{ width: 32, height: 32, background: '#0b1e2d', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative' }}>
          🔔
          {unreadCount > 0 && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
              style={{ position: 'absolute', top: -4, right: -4, width: 16, height: 16, background: '#ff3d5a', borderRadius: '50%', fontSize: 9, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'IBM Plex Mono' }}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </motion.div>
          )}
        </motion.div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, #00e5ff, #7c83fd)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#040d12', fontFamily: 'Syne' }}>
            {user?.name?.slice(0, 2).toUpperCase() || 'AK'}
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#e8f4f8' }}>{user?.name}</div>
            <div style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', textTransform: 'uppercase', letterSpacing: 0.5 }}>{user?.role}</div>
          </div>
          <motion.button whileHover={{ scale: 1.05 }} onClick={logout}
            style={{ background: 'transparent', border: '1px solid rgba(255,61,90,0.2)', borderRadius: 6, padding: '4px 8px', color: '#ff3d5a', fontSize: 11, fontFamily: 'IBM Plex Mono', cursor: 'pointer' }}>
            logout
          </motion.button>
        </div>
      </header>

      {/* SIDEBAR */}
      <nav style={{ background: '#071620', borderRight: '1px solid rgba(0,229,255,0.08)', padding: '16px 0', overflowY: 'auto' }}>
        {NAV.map(section => {
          if (section.adminOnly && user?.role !== 'admin') return null;
          return (
          <div key={section.section} style={{ padding: '0 12px', marginBottom: 8 }}>
            <div style={{ fontSize: 9, fontFamily: 'IBM Plex Mono', letterSpacing: 2, textTransform: 'uppercase', color: '#4d7d96', marginBottom: 6, padding: '0 8px' }}>
              {section.section}
            </div>
            {section.items.map(item => {
              const badge = item.badge === 'alerts' ? unreadCount : 0;
              return (
                <NavLink key={item.to} to={item.to} style={{ textDecoration: 'none' }}>
                  {({ isActive }) => (
                    <motion.div whileHover={{ x: 2 }}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 6, cursor: 'pointer', color: isActive ? '#00e5ff' : '#8eafc0', fontSize: 13, marginBottom: 2, border: `1px solid ${isActive ? 'rgba(0,229,255,0.15)' : 'transparent'}`, background: isActive ? 'rgba(0,229,255,0.06)' : 'transparent', transition: 'all 0.15s' }}>
                      <span style={{ width: 18, fontSize: 14, flexShrink: 0 }}>{item.icon}</span>
                      {item.label}
                      {badge > 0 && (
                        <span style={{ marginLeft: 'auto', background: '#ff3d5a', color: '#fff', fontSize: 9, fontFamily: 'IBM Plex Mono', padding: '2px 5px', borderRadius: 10, fontWeight: 600 }}>
                          {badge}
                        </span>
                      )}
                    </motion.div>
                  )}
                </NavLink>
              );
            })}
            <div style={{ height: 1, background: 'rgba(0,229,255,0.06)', margin: '8px 8px' }} />
          </div>
          );
        })}
      </nav>

      {/* MAIN */}
      <main style={{ overflowY: 'auto', background: '#040d12' }}>
        <AnimatePresence mode="wait">
          <motion.div key={location.pathname}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }} style={{ minHeight: '100%' }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* TICKER */}
      <footer style={{ gridColumn: '1/-1', background: '#071620', borderTop: '1px solid rgba(0,229,255,0.08)', padding: '0 20px', display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#4d7d96', overflow: 'hidden' }}>
        <span style={{ color: '#00e5ff', fontWeight: 600, letterSpacing: 1, whiteSpace: 'nowrap', flexShrink: 0 }}>LIVE</span>
        <div style={{ display: 'flex', gap: 24, animation: 'ticker 35s linear infinite', whiteSpace: 'nowrap' }}>
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 4, height: 4, borderRadius: '50%', background: item.color, display: 'inline-block' }} />
              <span style={{ color: '#8eafc0' }}>{item.text}</span>
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
}

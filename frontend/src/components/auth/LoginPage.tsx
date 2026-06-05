import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { authApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@epiwatch.gov.in');
  const [password, setPassword] = useState('Admin@123');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { token, user } = await authApi.login(email, password);
      setAuth(user, token);
      toast.success(`Welcome back, ${user.name}`);
      navigate('/dashboard');
    } catch {
      toast.error('Invalid credentials');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#040d12', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'DM Sans, sans-serif' }}>
      {/* Background grid */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(0,229,255,0.03) 1px, transparent 1px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        style={{ width: '100%', maxWidth: 420, padding: 24 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <motion.div animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 2, repeat: Infinity }}
            style={{ width: 12, height: 12, background: '#39ff8f', borderRadius: '50%', display: 'inline-block', marginBottom: 16 }} />
          <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 28, color: '#00e5ff', letterSpacing: -1 }}>
            EpiWatch
          </div>
          <div style={{ fontSize: 12, color: '#4d7d96', fontFamily: 'IBM Plex Mono', letterSpacing: 2, textTransform: 'uppercase', marginTop: 4 }}>
            Epidemic Surveillance System
          </div>
        </div>

        {/* Card */}
        <div style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.12)', borderRadius: 12, padding: 32 }}>
          <div style={{ fontSize: 13, color: '#8eafc0', marginBottom: 24, textAlign: 'center' }}>
            Government Health Authorities Access
          </div>

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#4d7d96', letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Email</label>
              <input value={email} onChange={e => setEmail(e.target.value)} type="email" required
                style={{ width: '100%', background: '#071620', border: '1px solid rgba(0,229,255,0.12)', borderRadius: 6, padding: '10px 12px', color: '#e8f4f8', fontSize: 13, outline: 'none', fontFamily: 'DM Sans' }} />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#4d7d96', letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Password</label>
              <input value={password} onChange={e => setPassword(e.target.value)} type="password" required
                style={{ width: '100%', background: '#071620', border: '1px solid rgba(0,229,255,0.12)', borderRadius: 6, padding: '10px 12px', color: '#e8f4f8', fontSize: 13, outline: 'none', fontFamily: 'DM Sans' }} />
            </div>

            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading}
              style={{ width: '100%', background: loading ? 'rgba(0,229,255,0.1)' : 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.3)', borderRadius: 6, padding: '12px', color: '#00e5ff', fontSize: 13, fontFamily: 'IBM Plex Mono', letterSpacing: 1, cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s' }}>
              {loading ? '• • •' : 'SECURE LOGIN →'}
            </motion.button>
          </form>

          {/* Demo accounts */}
          <div style={{ marginTop: 20, padding: 12, background: 'rgba(0,229,255,0.03)', borderRadius: 6, border: '1px solid rgba(0,229,255,0.06)' }}>
            <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', color: '#4d7d96', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>Demo Accounts</div>
            {[
              { label: 'Admin', email: 'admin@epiwatch.gov.in', role: 'Full control' },
              { label: 'Analyst', email: 'analyst@epiwatch.gov.in', role: 'Data insights' },
              { label: 'Viewer', email: 'viewer@epiwatch.gov.in', role: 'Read-only' },
            ].map(acc => (
              <div key={acc.email} onClick={() => { setEmail(acc.email); setPassword('Admin@123'); }}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', cursor: 'pointer' }}>
                <span style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', color: '#00e5ff', width: 50 }}>{acc.label}</span>
                <span style={{ fontSize: 10, color: '#4d7d96' }}>{acc.email}</span>
                <span style={{ fontSize: 9, color: '#4d7d96', marginLeft: 'auto' }}>{acc.role}</span>
              </div>
            ))}
            <div style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginTop: 6 }}>Password: Admin@123</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

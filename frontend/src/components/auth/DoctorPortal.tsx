import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { authApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

export default function DoctorPortal() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  // Login strictly
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Register strictly
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regDesig, setRegDesig] = useState('');
  const [regLicense, setRegLicense] = useState('');

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { token, user } = await authApi.login(loginEmail, loginPass);
      if (user.role !== 'doctor' && user.role !== 'admin') {
        toast.error('This portal is restricted to healthcare professionals.');
        setLoading(false);
        return;
      }
      setAuth(user, token);
      toast.success(`Welcome back, Dr. ${user.name}`);
      navigate('/dashboard'); // Doctors use the main dashboard for now, but with their role they could be restricted.
    } catch (err: any) {
      if (err.response?.data?.error) {
        toast.error(err.response.data.error);
      } else {
        toast.error('Invalid credentials or account pending.');
      }
    } finally {
      setLoading(false);
    }
  };

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.registerDoctor({
        name: regName,
        email: regEmail,
        password: regPass,
        organization: regOrg,
        designation: regDesig,
        medicalLicense: regLicense,
      });
      toast.success('Registration successful! Please wait for administrator approval.', { duration: 6000 });
      setIsLogin(true);
      setLoginEmail(regEmail);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { width: '100%', background: '#071620', border: '1px solid rgba(0,229,255,0.12)', borderRadius: 6, padding: '10px 12px', color: '#e8f4f8', fontSize: 13, outline: 'none', fontFamily: 'DM Sans', marginBottom: 16 };
  const labelStyle = { fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#4d7d96', letterSpacing: 1, textTransform: 'uppercase' as const, display: 'block', marginBottom: 6 };

  return (
    <div style={{ minHeight: '100vh', background: '#040d12', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'DM Sans, sans-serif' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(0,229,255,0.02) 1px, transparent 1px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: 440, padding: 24, zIndex: 1 }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 40, height: 40, margin: '0 auto 16px', background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.3)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00e5ff', fontSize: 20 }}>
            ✚
          </div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 24, color: '#e8f4f8', letterSpacing: -0.5 }}>
            Healthcare Portal
          </div>
          <div style={{ fontSize: 13, color: '#8eafc0', marginTop: 6 }}>
            Secure access for verified medical professionals
          </div>
        </div>

        {/* Card */}
        <div style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 12, padding: 32, position: 'relative', overflow: 'hidden' }}>
          
          <div style={{ display: 'flex', gap: 8, marginBottom: 24, padding: 4, background: '#071620', borderRadius: 8 }}>
            <button type="button" onClick={() => setIsLogin(true)} style={{ flex: 1, padding: '8px 0', borderRadius: 6, fontSize: 12, fontWeight: 600, fontFamily: 'IBM Plex Mono', color: isLogin ? '#00e5ff' : '#4d7d96', background: isLogin ? 'rgba(0,229,255,0.1)' : 'transparent', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}>
              SIGN IN
            </button>
            <button type="button" onClick={() => setIsLogin(false)} style={{ flex: 1, padding: '8px 0', borderRadius: 6, fontSize: 12, fontWeight: 600, fontFamily: 'IBM Plex Mono', color: !isLogin ? '#00e5ff' : '#4d7d96', background: !isLogin ? 'rgba(0,229,255,0.1)' : 'transparent', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}>
              REGISTER
            </button>
          </div>

          <AnimatePresence mode="wait">
            {isLogin ? (
              <motion.form key="login" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} onSubmit={submitLogin}>
                <label style={labelStyle}>Email Address</label>
                <input value={loginEmail} onChange={e => setLoginEmail(e.target.value)} type="email" required style={inputStyle} placeholder="dr.smith@hospital.org" />
                
                <label style={labelStyle}>Password</label>
                <input value={loginPass} onChange={e => setLoginPass(e.target.value)} type="password" required style={inputStyle} placeholder="••••••••" />

                <button type="submit" disabled={loading} style={{ marginTop: 8, width: '100%', background: loading ? 'rgba(0,229,255,0.1)' : 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.3)', borderRadius: 6, padding: '12px', color: '#00e5ff', fontSize: 13, fontFamily: 'IBM Plex Mono', letterSpacing: 1, cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s' }}>
                  {loading ? 'AUTHENTICATING...' : 'SECURE LOGIN →'}
                </button>
              </motion.form>
            ) : (
              <motion.form key="register" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} onSubmit={submitRegister}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Full Name</label>
                    <input value={regName} onChange={e => setRegName(e.target.value)} type="text" required style={inputStyle} placeholder="Dr. Jane Smith" />
                  </div>
                  <div>
                    <label style={labelStyle}>Work Email</label>
                    <input value={regEmail} onChange={e => setRegEmail(e.target.value)} type="email" required style={inputStyle} placeholder="email@hospital.org" />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Organization/Hospital</label>
                    <input value={regOrg} onChange={e => setRegOrg(e.target.value)} type="text" required style={inputStyle} placeholder="City General" />
                  </div>
                  <div>
                    <label style={labelStyle}>Designation</label>
                    <input value={regDesig} onChange={e => setRegDesig(e.target.value)} type="text" required style={inputStyle} placeholder="Chief of Staff" />
                  </div>
                </div>

                <label style={labelStyle}>Medical License Number</label>
                <input value={regLicense} onChange={e => setRegLicense(e.target.value)} type="text" required style={inputStyle} placeholder="MD-8472910-XX" />

                <label style={labelStyle}>Create Password</label>
                <input value={regPass} onChange={e => setRegPass(e.target.value)} type="password" minLength={8} required style={inputStyle} placeholder="Min. 8 characters" />

                <button type="submit" disabled={loading} style={{ marginTop: 8, width: '100%', background: loading ? '#00e5ff' : '#00b4cc', border: 'none', borderRadius: 6, padding: '12px', color: '#040d12', fontSize: 13, fontWeight: 700, fontFamily: 'IBM Plex Mono', letterSpacing: 1, cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s' }}>
                  {loading ? 'SUBMITTING...' : 'SUBMIT FOR VERIFICATION'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <div style={{ marginTop: 24, textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 16 }}>
            <span style={{ fontSize: 11, color: '#4d7d96' }}>Not a doctor? </span>
            <span onClick={() => navigate('/login')} style={{ fontSize: 11, color: '#00e5ff', cursor: 'pointer', fontFamily: 'IBM Plex Mono' }}>Return to Staff Login</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

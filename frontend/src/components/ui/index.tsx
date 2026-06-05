import { motion } from 'framer-motion';
import { ReactNode } from 'react';

// ─── PageHeader ───────────────────────────────────────────────
export function PageHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: 22, fontWeight: 700, letterSpacing: -0.5, color: '#e8f4f8' }}>{title}</h1>
      {sub && <div style={{ fontSize: 11, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginTop: 4, letterSpacing: 0.5 }}>{sub}</div>}
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────
export function Card({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 10, overflow: 'hidden', ...style }}>
      {children}
    </div>
  );
}

export function CardHeader({ children }: { children: ReactNode }) {
  return (
    <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(0,229,255,0.08)', display: 'flex', alignItems: 'center', gap: 10 }}>
      {children}
    </div>
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 13, fontWeight: 600, color: '#e8f4f8', letterSpacing: 0.3 }}>{children}</div>;
}

export function CardBody({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <div style={{ padding: 16, ...style }}>{children}</div>;
}

export function CardSpacer() {
  return <div style={{ flex: 1 }} />;
}

// ─── Badge ────────────────────────────────────────────────────
type BadgeVariant = 'live' | 'ai' | 'info' | 'warn' | 'danger';
const badgeStyles: Record<BadgeVariant, React.CSSProperties> = {
  live: { background: 'rgba(57,255,143,0.1)', color: '#39ff8f', border: '1px solid rgba(57,255,143,0.2)' },
  ai: { background: 'rgba(124,131,253,0.1)', color: '#7c83fd', border: '1px solid rgba(124,131,253,0.2)' },
  info: { background: 'rgba(0,229,255,0.1)', color: '#00e5ff', border: '1px solid rgba(0,229,255,0.2)' },
  warn: { background: 'rgba(255,140,66,0.1)', color: '#ff8c42', border: '1px solid rgba(255,140,66,0.25)' },
  danger: { background: 'rgba(255,61,90,0.1)', color: '#ff3d5a', border: '1px solid rgba(255,61,90,0.25)' },
};

export function Badge({ children, variant = 'info' }: { children: ReactNode; variant?: BadgeVariant }) {
  return (
    <span style={{ fontSize: 9, fontFamily: 'IBM Plex Mono', padding: '2px 6px', borderRadius: 4, letterSpacing: 0.5, textTransform: 'uppercase' as const, ...badgeStyles[variant] }}>
      {children}
    </span>
  );
}

// ─── RiskPill ─────────────────────────────────────────────────
type RiskLevel = 'critical' | 'high' | 'moderate' | 'low';
const riskStyles: Record<RiskLevel, React.CSSProperties> = {
  critical: { background: 'rgba(255,61,90,0.12)', color: '#ff3d5a', border: '1px solid rgba(255,61,90,0.25)' },
  high: { background: 'rgba(255,140,66,0.12)', color: '#ff8c42', border: '1px solid rgba(255,140,66,0.25)' },
  moderate: { background: 'rgba(124,131,253,0.12)', color: '#7c83fd', border: '1px solid rgba(124,131,253,0.25)' },
  low: { background: 'rgba(57,255,143,0.08)', color: '#39ff8f', border: '1px solid rgba(57,255,143,0.2)' },
};

export function RiskPill({ level }: { level: RiskLevel | string }) {
  const l = (level || 'low').toLowerCase() as RiskLevel;
  return (
    <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: 10, fontFamily: 'IBM Plex Mono', fontWeight: 500, ...riskStyles[l] }}>
      {l.toUpperCase()}
    </span>
  );
}

// ─── MetricCard ───────────────────────────────────────────────
export function MetricCard({
  label, value, delta, deltaDir = 'up', accentColor = '#00e5ff', sub,
}: {
  label: string; value: string | number; delta?: string; deltaDir?: 'up' | 'down'; accentColor?: string; sub?: string;
}) {
  return (
    <motion.div whileHover={{ y: -2 }}
      style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 10, padding: 16, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: accentColor, opacity: 0.6 }} />
      <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', marginBottom: 10 }}>{label}</div>
      <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 28, fontWeight: 700, color: '#e8f4f8', lineHeight: 1, marginBottom: 6 }}>{value}</div>
      {delta && (
        <div style={{ fontSize: 11, fontFamily: 'IBM Plex Mono', color: deltaDir === 'up' ? '#ff3d5a' : '#39ff8f', display: 'flex', alignItems: 'center', gap: 4 }}>
          {deltaDir === 'up' ? '▲' : '▼'} {delta}
          {sub && <span style={{ color: '#4d7d96' }}>&nbsp;{sub}</span>}
        </div>
      )}
    </motion.div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────
export function Skeleton({ width = '100%', height = 20, borderRadius = 6 }: { width?: string | number; height?: number; borderRadius?: number }) {
  return (
    <div style={{
      width, height, borderRadius,
      background: 'linear-gradient(90deg, #0b1e2d 25%, #0d1f2e 50%, #0b1e2d 75%)',
      backgroundSize: '200%',
      animation: 'shimmer 1.5s infinite',
    }} />
  );
}

// ─── FilterBar ────────────────────────────────────────────────
export function FilterBtn({ children, active, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={onClick}
      style={{ background: active ? 'rgba(0,229,255,0.06)' : '#0b1e2d', border: `1px solid ${active ? 'rgba(0,229,255,0.2)' : 'rgba(0,229,255,0.08)'}`, borderRadius: 6, padding: '6px 12px', fontSize: 11, fontFamily: 'IBM Plex Mono', color: active ? '#00e5ff' : '#8eafc0', cursor: 'pointer', letterSpacing: 0.5 }}>
      {children}
    </motion.button>
  );
}

export function ActionBtn({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={onClick}
      style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 6, padding: '6px 14px', fontSize: 11, fontFamily: 'IBM Plex Mono', color: '#00e5ff', cursor: 'pointer', letterSpacing: 0.5 }}>
      {children}
    </motion.button>
  );
}

// ─── Table ────────────────────────────────────────────────────
export function DataTable({ children }: { children: ReactNode }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
      {children}
    </table>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead>{children}</thead>;
}

export function TH({ children }: { children: ReactNode }) {
  return (
    <th style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid rgba(0,229,255,0.08)' }}>
      {children}
    </th>
  );
}

export function TD({ children, mono, color }: { children: ReactNode; mono?: boolean; color?: string }) {
  return (
    <td style={{ padding: '9px 10px', borderBottom: '1px solid rgba(255,255,255,0.03)', color: color || '#8eafc0', fontFamily: mono ? 'IBM Plex Mono' : 'inherit' }}>
      {children}
    </td>
  );
}

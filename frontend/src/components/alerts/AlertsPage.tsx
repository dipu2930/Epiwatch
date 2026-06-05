import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { alertsApi } from '../../services/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import { PageHeader, Card, CardBody, RiskPill, FilterBtn, ActionBtn, Skeleton } from '../ui';
import toast from 'react-hot-toast';

const SEV_STYLE: Record<string, React.CSSProperties> = {
  critical:   { background: 'rgba(255,61,90,0.07)',  borderLeft: '3px solid #ff3d5a' },
  warning:    { background: 'rgba(255,140,66,0.07)', borderLeft: '3px solid #ff8c42' },
  info:       { background: 'rgba(124,131,253,0.07)',borderLeft: '3px solid #7c83fd' },
  monitoring: { background: 'rgba(0,229,255,0.04)',  borderLeft: '3px solid #00b4cc' },
};
const ICON_STYLE: Record<string, React.CSSProperties> = {
  critical:   { background: 'rgba(255,61,90,0.15)',  color: '#ff3d5a' },
  warning:    { background: 'rgba(255,140,66,0.15)', color: '#ff8c42' },
  info:       { background: 'rgba(124,131,253,0.15)',color: '#7c83fd' },
  monitoring: { background: 'rgba(0,229,255,0.1)',   color: '#00e5ff' },
};
const ICONS: Record<string, string> = { critical: '⚠', warning: '◌', info: '◉', monitoring: '○' };
const SEVERITY_FILTERS = ['all', 'critical', 'warning', 'info', 'monitoring'];

export default function AlertsPage() {
  const [filter, setFilter] = useState('all');
  const qc = useQueryClient();
  const { on } = useWebSocket(['alerts', '*']);

  const { data, isLoading } = useQuery({
    queryKey: ['alerts', filter],
    queryFn: () => alertsApi.list({ severity: filter === 'all' ? undefined : filter, limit: 50 }),
    refetchInterval: 120_000,
  });

  useEffect(() => {
    const unsubs = [
      on('new_alerts', () => {
        qc.invalidateQueries({ queryKey: ['alerts'] });
        toast('New Genuine Alert Received', { icon: '🔔' });
      })
    ];
    return () => unsubs.forEach(unsub => unsub && unsub());
  }, [on, qc]);

  const markRead = useMutation({
    mutationFn: alertsApi.markRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });

  const resolve = useMutation({
    mutationFn: alertsApi.resolve,
    onSuccess: () => { toast.success('Alert resolved'); qc.invalidateQueries({ queryKey: ['alerts'] }); },
  });

  const alerts = data?.data || [];

  return (
    <div style={{ padding: 24 }}>
      <PageHeader title="Alert Center" sub={`${data?.pagination?.total ?? 0} ALERTS · REAL-TIME`} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {SEVERITY_FILTERS.map(f => (
          <FilterBtn key={f} active={filter === f} onClick={() => setFilter(f)}>
            {f.toUpperCase()}
          </FilterBtn>
        ))}
        <div style={{ flex: 1 }} />
        <ActionBtn onClick={() => toast.success('Exporting PDF…')}>Export PDF</ActionBtn>
        <ActionBtn onClick={() => { alerts.forEach((a: any) => markRead.mutate(a.id)); toast.success('All marked read'); }}>Mark All Read</ActionBtn>
      </div>

      <Card>
        <CardBody style={{ padding: 12 }}>
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ marginBottom: 10 }}><Skeleton height={80} /></div>)
            : alerts.length === 0
              ? <div style={{ textAlign: 'center', padding: 40, color: '#4d7d96', fontFamily: 'IBM Plex Mono', fontSize: 12 }}>No alerts matching filter</div>
              : alerts.map((alert: any) => {
                const sev = alert.severity || 'info';
                return (
                  <motion.div key={alert.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                    whileHover={{ x: 2 }}
                    style={{ ...SEV_STYLE[sev], borderRadius: 8, padding: '12px 14px', marginBottom: 8, opacity: alert.is_resolved ? 0.5 : 1 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{ width: 24, height: 24, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0, marginTop: 2, ...ICON_STYLE[sev] }}>
                        {ICONS[sev]}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                          <div style={{ fontSize: 13, fontWeight: 500, color: '#e8f4f8' }}>{alert.title}</div>
                          {alert.risk_score && (
                            <div style={{ width: 36, height: 36, borderRadius: '50%', border: `2px solid ${SEV_STYLE[sev].borderLeft?.toString().replace('3px solid ', '')}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 600, color: SEV_STYLE[sev].borderLeft?.toString().replace('3px solid ', ''), flexShrink: 0 }}>
                              {Number(alert.risk_score).toFixed(1)}
                            </div>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: '#8eafc0', marginBottom: 6 }}>{alert.description}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono' }}>
                            {alert.state_name || 'National'} · {new Date(alert.created_at).toLocaleString()}
                          </span>
                          {(alert.tags || []).map((tag: string) => (
                            <span key={tag} style={{ fontSize: 9, fontFamily: 'IBM Plex Mono', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 3, padding: '1px 5px', color: '#4d7d96' }}>
                              {tag}
                            </span>
                          ))}
                          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                            {!alert.is_read && (
                              <motion.button whileTap={{ scale: 0.95 }} onClick={() => markRead.mutate(alert.id)}
                                style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 4, padding: '2px 8px', color: '#00e5ff', cursor: 'pointer' }}>
                                Mark Read
                              </motion.button>
                            )}
                            {!alert.is_resolved && (
                              <motion.button whileTap={{ scale: 0.95 }} onClick={() => resolve.mutate(alert.id)}
                                style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', background: 'rgba(57,255,143,0.06)', border: '1px solid rgba(57,255,143,0.15)', borderRadius: 4, padding: '2px 8px', color: '#39ff8f', cursor: 'pointer' }}>
                                Resolve
                              </motion.button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
        </CardBody>
      </Card>
    </div>
  );
}

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { casesApi, reportsApi } from '../../services/api';
import { PageHeader, Card, CardBody, FilterBtn, ActionBtn, Skeleton } from '../ui';
import toast from 'react-hot-toast';

const STATUS_STYLE: Record<string, React.CSSProperties> = {
  recovered:    { background: 'rgba(57,255,143,0.08)',  color: '#39ff8f' },
  hospitalized: { background: 'rgba(255,140,66,0.1)',   color: '#ff8c42' },
  isolated:     { background: 'rgba(124,131,253,0.1)',  color: '#7c83fd' },
  deceased:     { background: 'rgba(255,61,90,0.1)',    color: '#ff3d5a' },
  monitoring:   { background: 'rgba(0,229,255,0.06)',   color: '#00e5ff' },
};

const LAB_COLOR: Record<string, string> = {
  confirmed: '#39ff8f', pending: '#ff8c42', negative: '#4d7d96', inconclusive: '#ff3d5a',
};

export default function CasesPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);

  // New Case State
  const [newCase, setNewCase] = useState({
    disease_id: 1, state_id: 1, district_id: 1, patient_age: 30, patient_sex: 'M',
    lab_result: 'pending', status: 'monitoring',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['cases', statusFilter, page],
    queryFn: () => casesApi.list({
      status: statusFilter === 'all' ? undefined : statusFilter,
      page, limit: 15,
    }),
    refetchInterval: 30_000,
  });

  const createCase = useMutation({
    mutationFn: casesApi.create,
    onSuccess: () => {
      toast.success('Case isolated and logged successfully');
      setShowAddModal(false);
      qc.invalidateQueries({ queryKey: ['cases'] });
    },
    onError: () => toast.error('Failed to log case'),
  });

  async function handleExportCSV() {
    try {
      const blob = await reportsApi.exportCases({ status: statusFilter === 'all' ? undefined : statusFilter });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `epiwatch-cases-${Date.now()}.csv`;
      a.click(); URL.revokeObjectURL(url);
      toast.success('CSV exported successfully');
    } catch {
      toast.error('CSV Export failed');
    }
  }

  const cases = data?.data || [];
  const total = data?.pagination?.total || 0;
  const totalPages = Math.ceil(total / 15);

  return (
    <div style={{ padding: 24, position: 'relative' }}>
      <PageHeader title="Case Management" sub={`${total.toLocaleString()} TOTAL CASES · LIVE TRACKING`} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {['all', 'hospitalized', 'recovered', 'isolated', 'deceased', 'monitoring'].map(f => (
          <FilterBtn key={f} active={statusFilter === f} onClick={() => { setStatusFilter(f); setPage(1); }}>
            {f.toUpperCase()}
          </FilterBtn>
        ))}
        <div style={{ flex: 1 }} />
        <ActionBtn onClick={handleExportCSV}>Export CSV</ActionBtn>
        <ActionBtn onClick={() => setShowAddModal(true)}>Add Case</ActionBtn>
      </div>

      <Card>
        <CardBody style={{ padding: 0 }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  {['Case ID', 'Age/Sex', 'Disease', 'District', 'State', 'Lab Result', 'Status', 'Days', 'Outcome'].map(h => (
                    <th key={h} style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid rgba(0,229,255,0.08)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i}><td colSpan={9} style={{ padding: 6 }}><Skeleton height={28} /></td></tr>
                  ))
                  : cases.map((c: any) => {
                    const days = c.reported_date
                      ? Math.floor((Date.now() - new Date(c.reported_date).getTime()) / 86400000)
                      : '—';
                    return (
                      <motion.tr key={c.id} whileHover={{ backgroundColor: 'rgba(0,229,255,0.02)' }}
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '9px 10px', fontFamily: 'IBM Plex Mono', color: '#00e5ff', whiteSpace: 'nowrap' }}>{c.case_ref}</td>
                        <td style={{ padding: '9px 10px', color: '#8eafc0' }}>{c.patient_age}/{c.patient_sex}</td>
                        <td style={{ padding: '9px 10px', color: '#e8f4f8' }}>{c.disease_name}</td>
                        <td style={{ padding: '9px 10px', color: '#8eafc0' }}>{c.district_name}</td>
                        <td style={{ padding: '9px 10px', color: '#8eafc0' }}>{c.state_name}</td>
                        <td style={{ padding: '9px 10px', fontFamily: 'IBM Plex Mono', fontSize: 11, color: LAB_COLOR[c.lab_result] || '#4d7d96' }}>
                          {(c.lab_result || 'pending').toUpperCase()}
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <span style={{ display: 'inline-block', padding: '2px 7px', borderRadius: 10, fontSize: 10, fontFamily: 'IBM Plex Mono', ...STATUS_STYLE[c.status] || STATUS_STYLE.monitoring }}>
                            {c.status}
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px', fontFamily: 'IBM Plex Mono', color: '#4d7d96' }}>{days}</td>
                        <td style={{ padding: '9px 10px', color: c.outcome === 'Deceased' ? '#ff3d5a' : c.outcome === 'Recovered' ? '#39ff8f' : '#4d7d96', fontSize: 11 }}>
                          {c.outcome || 'Ongoing'}
                        </td>
                      </motion.tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderTop: '1px solid rgba(0,229,255,0.08)' }}>
              <span style={{ fontSize: 11, color: '#4d7d96', fontFamily: 'IBM Plex Mono', flex: 1 }}>
                Page {page} of {totalPages} · {total.toLocaleString()} cases
              </span>
              {page > 1 && (
                <motion.button whileTap={{ scale: 0.95 }} onClick={() => setPage(p => p - 1)}
                  style={{ background: '#071620', border: '1px solid rgba(0,229,255,0.12)', borderRadius: 5, padding: '4px 10px', color: '#00e5ff', fontSize: 11, fontFamily: 'IBM Plex Mono', cursor: 'pointer' }}>← PREV</motion.button>
              )}
              {page < totalPages && (
                <motion.button whileTap={{ scale: 0.95 }} onClick={() => setPage(p => p + 1)}
                  style={{ background: '#071620', border: '1px solid rgba(0,229,255,0.12)', borderRadius: 5, padding: '4px 10px', color: '#00e5ff', fontSize: 11, fontFamily: 'IBM Plex Mono', cursor: 'pointer' }}>NEXT →</motion.button>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Add Case Modal Form */}
      <AnimatePresence>
        {showAddModal && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(4,13,18,0.85)', backdropFilter: 'blur(4px)' }}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 12, padding: 24, width: '100%', maxWidth: 400 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: '#e8f4f8', marginBottom: 16 }}>Log New Patient Case</div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 4, display: 'block' }}>Disease ID</label>
                  <input type="number" min={1} max={10} value={newCase.disease_id} onChange={e => setNewCase({ ...newCase, disease_id: Number(e.target.value) })} style={{ width: '100%', background: '#040d12', border: '1px solid rgba(0,229,255,0.1)', color: '#e8f4f8', padding: '6px 10px', borderRadius: 4, fontSize: 12 }} />
                </div>
                <div>
                  <label style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 4, display: 'block' }}>State ID</label>
                  <input type="number" min={1} max={36} value={newCase.state_id} onChange={e => setNewCase({ ...newCase, state_id: Number(e.target.value) })} style={{ width: '100%', background: '#040d12', border: '1px solid rgba(0,229,255,0.1)', color: '#e8f4f8', padding: '6px 10px', borderRadius: 4, fontSize: 12 }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 4, display: 'block' }}>Age</label>
                  <input type="number" min={1} max={120} value={newCase.patient_age} onChange={e => setNewCase({ ...newCase, patient_age: Number(e.target.value) })} style={{ width: '100%', background: '#040d12', border: '1px solid rgba(0,229,255,0.1)', color: '#e8f4f8', padding: '6px 10px', borderRadius: 4, fontSize: 12 }} />
                </div>
                <div>
                  <label style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 4, display: 'block' }}>Sex</label>
                  <select value={newCase.patient_sex} onChange={e => setNewCase({ ...newCase, patient_sex: e.target.value })} style={{ width: '100%', background: '#040d12', border: '1px solid rgba(0,229,255,0.1)', color: '#e8f4f8', padding: '6px 10px', borderRadius: 4, fontSize: 12 }}>
                    <option value="M">Male</option><option value="F">Female</option><option value="O">Other</option>
                  </select>
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                <div>
                  <label style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 4, display: 'block' }}>Lab Result</label>
                  <select value={newCase.lab_result} onChange={e => setNewCase({ ...newCase, lab_result: e.target.value })} style={{ width: '100%', background: '#040d12', border: '1px solid rgba(0,229,255,0.1)', color: '#e8f4f8', padding: '6px 10px', borderRadius: 4, fontSize: 12 }}>
                    <option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="negative">Negative</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 4, display: 'block' }}>Status</label>
                  <select value={newCase.status} onChange={e => setNewCase({ ...newCase, status: e.target.value })} style={{ width: '100%', background: '#040d12', border: '1px solid rgba(0,229,255,0.1)', color: '#e8f4f8', padding: '6px 10px', borderRadius: 4, fontSize: 12 }}>
                    <option value="monitoring">Monitoring</option><option value="isolated">Isolated</option><option value="hospitalized">Hospitalized</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button onClick={() => setShowAddModal(false)} style={{ padding: '8px 16px', background: 'transparent', color: '#8eafc0', border: 'none', cursor: 'pointer', fontSize: 12 }}>Cancel</button>
                <button onClick={() => createCase.mutate(newCase)} disabled={createCase.isPending} style={{ padding: '8px 16px', background: '#00e5ff', color: '#040d12', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>{createCase.isPending ? 'Logging...' : 'Submit Case'}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

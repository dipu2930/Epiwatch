import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { reportsApi } from '../../services/api';
import { PageHeader, Card, CardHeader, CardTitle, CardBody, Skeleton } from '../ui';
import toast from 'react-hot-toast';

const REPORT_TYPES = [
  { icon: '📄', title: 'Weekly Surveillance Report', desc: 'PDF · All states · 7-day summary', color: '#ff3d5a', format: 'PDF' },
  { icon: '📊', title: 'Case Data Export', desc: 'CSV · All cases · Filterable fields', color: '#39ff8f', format: 'CSV' },
  { icon: '🔮', title: 'AI Prediction Report', desc: 'PDF · 14–30 day forecasts · Confidence bands', color: '#7c83fd', format: 'PDF' },
  { icon: '🗺', title: 'Ministry Dashboard PDF', desc: 'PDF · Executive summary · Map + charts', color: '#ff8c42', format: 'PDF' },
];

export default function ReportsPage() {
  const { data: summary, isLoading } = useQuery({
    queryKey: ['reports-summary'],
    queryFn: () => reportsApi.summary(),
  });

  async function handleExportCSV() {
    try {
      const blob = await reportsApi.exportCases();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `epiwatch-cases-${Date.now()}.csv`;
      a.click(); URL.revokeObjectURL(url);
      toast.success('CSV exported successfully');
    } catch {
      toast.error('Export failed');
    }
  }

  async function handleExportPDF(title: string) {
      toast.success(`Generating ${title} PDF...`);
      
      // Target the entire page content container for report generation
      const element = document.getElementById('main-content-area') || document.body;
      
      // Dynamically inject html2pdf package to avoid typescript/npm dependencies
      if (!(window as any).html2pdf) {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        document.body.appendChild(script);
        await new Promise(resolve => { script.onload = resolve; });
      }
      
      const opt = {
        margin:       0.3,
        filename:     `${title.replace(/\s+/g, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, logging: false },
        jsPDF:        { unit: 'in', format: 'a4', orientation: 'landscape' }
      };
      
      try {
        await (window as any).html2pdf().set(opt).from(element).save();
        toast.success(`Successfully downloaded ${title} PDF`);
      } catch (err) {
        toast.error('Failed to generate PDF');
      }
    }

  return (
    <div style={{ padding: 24 }} id="report-source-container">
      <PageHeader title="Reports & Export" sub="GENERATE AUTOMATED SURVEILLANCE REPORTS" />

      {/* Summary metrics */}
      {isLoading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 24 }}>
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={80} />)}
        </div>
      ) : summary?.overview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Total Outbreaks', value: summary.overview.total_outbreaks, color: '#ff8c42' },
            { label: 'Total Cases', value: Number(summary.overview.total_cases || 0).toLocaleString(), color: '#ff3d5a' },
            { label: 'Recovered', value: Number(summary.overview.total_recovered || 0).toLocaleString(), color: '#39ff8f' },
            { label: 'Avg Risk Score', value: summary.overview.avg_risk_score, color: '#7c83fd' },
          ].map(m => (
            <div key={m.label} style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 10, padding: 16, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: m.color, opacity: 0.6 }} />
              <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', marginBottom: 8 }}>{m.label}</div>
              <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 22, fontWeight: 700, color: m.color }}>{m.value}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card>
          <CardHeader><CardTitle>Quick Export</CardTitle></CardHeader>
          <CardBody>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {REPORT_TYPES.map((r, i) => (
                <motion.div key={i} whileHover={{ borderColor: 'rgba(0,229,255,0.2)', x: 2 }}
                  style={{ background: '#071620', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 8, padding: 14, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', transition: 'border-color 0.2s' }}
                  onClick={() => r.format === 'CSV' ? handleExportCSV() : handleExportPDF(r.title)}>
                  <div style={{ width: 36, height: 36, background: `${r.color}18`, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                    {r.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#e8f4f8', marginBottom: 2 }}>{r.title}</div>
                    <div style={{ fontSize: 11, color: '#4d7d96' }}>{r.desc}</div>
                  </div>
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 6, padding: '5px 12px', color: '#00e5ff', fontSize: 11, fontFamily: 'IBM Plex Mono', cursor: 'pointer' }}>
                    Export
                  </motion.button>
                </motion.div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Disease breakdown */}
          {summary?.byDisease && (
            <Card>
              <CardHeader><CardTitle>Disease Breakdown (30d)</CardTitle></CardHeader>
              <CardBody style={{ padding: 0 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr>
                      {['Disease', 'Outbreaks', 'Cases'].map(h => (
                        <th key={h} style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', padding: '7px 10px', textAlign: 'left', borderBottom: '1px solid rgba(0,229,255,0.08)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summary.byDisease.map((d: any) => (
                      <tr key={d.disease} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '8px 10px', color: '#e8f4f8' }}>{d.disease}</td>
                        <td style={{ padding: '8px 10px', fontFamily: 'IBM Plex Mono', color: '#8eafc0' }}>{d.outbreaks}</td>
                        <td style={{ padding: '8px 10px', fontFamily: 'IBM Plex Mono', color: '#ff8c42' }}>{Number(d.cases || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardBody>
            </Card>
          )}

          {/* Top states */}
          {summary?.byState && (
            <Card>
              <CardHeader><CardTitle>Top States (30d)</CardTitle></CardHeader>
              <CardBody style={{ padding: 0 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr>
                      {['State', 'Cases'].map(h => (
                        <th key={h} style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', padding: '7px 10px', textAlign: 'left', borderBottom: '1px solid rgba(0,229,255,0.08)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summary.byState.slice(0, 5).map((s: any) => (
                      <tr key={s.state} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '8px 10px', color: '#e8f4f8' }}>{s.state}</td>
                        <td style={{ padding: '8px 10px', fontFamily: 'IBM Plex Mono', color: '#ff3d5a' }}>{Number(s.cases || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer
} from 'recharts';
import { nlpApi } from '../../services/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import { PageHeader, Card, CardHeader, CardTitle, CardBody, CardSpacer, Badge, Skeleton } from '../ui';

const LANG_COLORS: Record<string, string> = {
  en: '#00e5ff', hi: '#ff3d5a', bn: '#7c83fd',
  ta: '#ff8c42', te: '#39ff8f', pa: '#ffd166', other: '#8eafc0',
};
const SOURCE_STYLE: Record<string, React.CSSProperties> = {
  news:       { background: 'rgba(0,229,255,0.1)',   color: '#00e5ff' },
  social:     { background: 'rgba(124,131,253,0.1)', color: '#7c83fd' },
  report:     { background: 'rgba(255,140,66,0.1)',  color: '#ff8c42' },
  who:        { background: 'rgba(57,255,143,0.08)', color: '#39ff8f' },
  government: { background: 'rgba(255,61,90,0.1)',   color: '#ff3d5a' },
};

export default function NLPPage() {
  const qc = useQueryClient();
  const { on } = useWebSocket(['nlp']);
  const [liveSignals, setLiveSignals] = useState<any[]>([]);

  const { data: signals, isLoading: sigLoading } = useQuery({
    queryKey: ['nlp-signals'],
    queryFn: () => nlpApi.signals({ limit: 20, min_score: 0.5 }),
    refetchInterval: 60_000,
  });

  const { data: keywords = [], isLoading: kwLoading } = useQuery({
    queryKey: ['nlp-keywords'],
    queryFn: () => nlpApi.keywordFrequency(24),
    refetchInterval: 60_000,
  });

  const { data: langs = [], isLoading: langLoading } = useQuery({
    queryKey: ['nlp-langs'],
    queryFn: nlpApi.languageDistribution,
    refetchInterval: 60_000,
  });

  const { data: stats } = useQuery({
    queryKey: ['nlp-stats'],
    queryFn: nlpApi.stats,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (signals?.data && liveSignals.length === 0) {
      setLiveSignals(signals.data);
    }
  }, [signals]);

  useEffect(() => {
    const unsub = on('nlp_signals', (newSignals: any) => {
      setLiveSignals(prev => {
        const next = [...newSignals, ...prev];
        // Ensure uniqueness by ID
        const unique = next.filter((v, i, a) => a.findIndex(t => (t.id === v.id)) === i);
        return unique.slice(0, 20);
      });
      qc.invalidateQueries({ queryKey: ['nlp-stats'] });
      qc.invalidateQueries({ queryKey: ['nlp-keywords'] });
    });
    return () => {
      if (unsub) unsub();
    };
  }, [on, qc]);

  return (
    <div style={{ padding: 24 }}>
      <PageHeader title="NLP Surveillance Engine"
        sub={`MONITORING 847 FEEDS · ${stats?.languages_detected || 11} LANGUAGES · ${stats?.total_signals || 0} SIGNALS PROCESSED`} />

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Total Signals', value: Number(stats?.total_signals || 0).toLocaleString(), color: '#00e5ff' },
          { label: 'Last 24h', value: Number(stats?.last_24h || 0).toLocaleString(), color: '#7c83fd' },
          { label: 'Alerts Triggered', value: Number(stats?.alerts_triggered || 0).toLocaleString(), color: '#ff3d5a' },
          { label: 'Avg Relevance', value: `${Number(stats?.avg_relevance || 0).toFixed(2)}`, color: '#39ff8f' },
        ].map(m => (
          <div key={m.label} style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 10, padding: 16, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: m.color, opacity: 0.6 }} />
            <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', marginBottom: 8 }}>{m.label}</div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 24, fontWeight: 700, color: m.color }}>{m.value}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card>
          <CardHeader>
            <CardTitle>Keyword Frequency — 24h</CardTitle>
            <CardSpacer />
            <Badge variant="ai">AI · NLP</Badge>
          </CardHeader>
          <CardBody>
            {kwLoading ? <Skeleton height={200} /> : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={keywords.slice(0, 12)} layout="vertical" margin={{ left: -10, right: 10 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#4d7d96', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="keyword" tick={{ fill: '#8eafc0', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} width={70} />
                  <Tooltip contentStyle={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                  <Bar dataKey="frequency" fill="#00b4cc" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Language Distribution</CardTitle></CardHeader>
          <CardBody>
            {langLoading ? <Skeleton height={160} /> : (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={langs} dataKey="count" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2}>
                      {langs.map((l: any) => (
                        <Cell key={l.language} fill={LANG_COLORS[l.language] || '#8eafc0'} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any, _, p: any) => [v, p.payload.language]}
                      contentStyle={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginTop: 8 }}>
                  {langs.map((l: any) => (
                    <span key={l.language} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#4d7d96' }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: LANG_COLORS[l.language] || '#8eafc0', display: 'inline-block' }} />
                      {l.language.toUpperCase()} {l.pct}%
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Live signal feed */}
      <Card>
        <CardHeader>
          <CardTitle>Live Signal Feed</CardTitle>
          <CardSpacer />
          <Badge variant="live">● {stats?.last_hour || 0} NEW THIS HOUR</Badge>
        </CardHeader>
        <CardBody style={{ padding: 8 }}>
          {sigLoading && liveSignals.length === 0
            ? Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ marginBottom: 8 }}><Skeleton height={70} /></div>)
            : liveSignals.map((sig: any) => (
              <motion.div key={sig.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                style={{ background: '#071620', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 7, padding: '10px 12px', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 5 }}>
                  <span style={{ fontSize: 9, fontFamily: 'IBM Plex Mono', letterSpacing: 0.5, textTransform: 'uppercase', padding: '2px 6px', borderRadius: 3, fontWeight: 500, ...SOURCE_STYLE[sig.source] || SOURCE_STYLE.news }}>
                    {sig.source_name || sig.source}
                  </span>
                  <span style={{ fontSize: 12, color: '#8eafc0', flex: 1 }}>{sig.raw_text?.slice(0, 100)}{sig.raw_text?.length > 100 ? '…' : ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#39ff8f', fontWeight: 500 }}>
                    Score: {Number(sig.relevance_score).toFixed(2)}
                  </span>
                  <div style={{ flex: 1, height: 3, background: '#040d12', borderRadius: 2 }}>
                    <div style={{ height: 3, borderRadius: 2, background: 'linear-gradient(90deg, #00b4cc, #39ff8f)', width: `${Number(sig.relevance_score) * 100}%` }} />
                  </div>
                  <span style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono' }}>
                    {sig.state_name || 'Unknown'} · {sig.language?.toUpperCase()}
                  </span>
                  {sig.disease_name && (
                    <span style={{ fontSize: 9, background: 'rgba(255,140,66,0.1)', color: '#ff8c42', border: '1px solid rgba(255,140,66,0.2)', borderRadius: 3, padding: '1px 5px', fontFamily: 'IBM Plex Mono' }}>
                      {sig.disease_name}
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
        </CardBody>
      </Card>
    </div>
  );
}

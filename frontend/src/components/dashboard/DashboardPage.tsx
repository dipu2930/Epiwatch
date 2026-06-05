import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { dashboardApi } from '../../services/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import {
  PageHeader, MetricCard, Card, CardHeader, CardTitle, CardBody, CardSpacer, Badge, Skeleton
} from '../ui';

const COLORS = ['#ff3d5a', '#ff8c42', '#7c83fd', '#00e5ff', '#39ff8f', '#ffd166', '#06d6a0', '#118ab2'];

const ALERT_STYLE: Record<string, React.CSSProperties> = {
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

const ICON_CHAR: Record<string, string> = {
  critical: '⚠', warning: '◌', info: '◉', monitoring: '○',
};

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, padding: '10px 14px', fontSize: 12, fontFamily: 'IBM Plex Mono' }}>
      <div style={{ color: '#4d7d96', marginBottom: 6, fontSize: 10 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ color: p.color, marginBottom: 2 }}>
          {p.name}: <strong>{Number(p.value).toLocaleString()}</strong>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const qc = useQueryClient();
  const { on } = useWebSocket(['*']);

  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ['dashboard-metrics'],
    queryFn: dashboardApi.metrics,
    refetchInterval: 60_000,
  });

  const { data: trend = [], isLoading: trendLoading } = useQuery({
    queryKey: ['dashboard-trend'],
    queryFn: () => dashboardApi.trend(30),
    refetchInterval: 120_000,
  });

  const { data: diseases = [], isLoading: diseaseLoading } = useQuery({
    queryKey: ['disease-distribution'],
    queryFn: dashboardApi.diseaseDistribution,
  });

  const { data: activity = [], isLoading: activityLoading } = useQuery({
    queryKey: ['activity-feed'],
    queryFn: () => dashboardApi.activityFeed(8),
    refetchInterval: 30_000,
  });

  const { data: stateSummary = [] } = useQuery({
    queryKey: ['state-summary'],
    queryFn: dashboardApi.stateSummary,
    refetchInterval: 60_000,
  });

  const [liveTrend, setLiveTrend] = useState<any[]>([]);
  const [liveActivity, setLiveActivity] = useState<any[]>([]);

  useEffect(() => {
    if (trend.length > 0 && liveTrend.length === 0) {
      setLiveTrend(trend.map((d: any) => ({
        date: d.date ? d.date.slice(5) : '',
        'New Cases': Number(d.new_cases || 0),
        Recoveries: Number(d.recovered || 0),
        Deaths: Number(d.deaths || 0),
      })));
    }
  }, [trend]);

  useEffect(() => {
    if (activity.length > 0 && liveActivity.length === 0) {
      setLiveActivity(activity);
    }
  }, [activity]);

  // Live WS metric updates
  useEffect(() => {
    const unsubs = [
      on('metrics_update', () => qc.invalidateQueries({ queryKey: ['dashboard-metrics'] })),
      on('live_tick', (tick: any) => {
        setLiveTrend(prev => {
          const next = [...prev, tick];
          if (next.length > 30) next.shift(); // Keep chart sliding window alive
          return next;
        });
      }),
      on('new_alerts', (alerts: any) => {
        setLiveActivity(prev => {
          return [...alerts, ...prev].slice(0, 8);
        });
      }),
      on('nlp_signals', (signals: any) => {
        setLiveActivity(prev => {
          return [...signals, ...prev].slice(0, 8);
        });
      })
    ];
    return () => unsubs.forEach(unsub => unsub && unsub());
  }, [on, qc]);

  const trendFormatted = trend.map((d: any) => ({
    date: d.date ? d.date.slice(5) : '',
    'New Cases': Number(d.new_cases || 0),
    Recoveries: Number(d.recovered || 0),
    Deaths: Number(d.deaths || 0),
  }));

  const topStates = [...stateSummary]
    .sort((a: any, b: any) => Number(b.total_cases) - Number(a.total_cases))
    .slice(0, 6);

  const riskColor: Record<string, string> = {
    critical: '#ff3d5a', high: '#ff8c42', moderate: '#7c83fd', low: '#39ff8f',
  };

  return (
    <div style={{ padding: 24 }}>
      <PageHeader
        title="Epidemic Surveillance Dashboard"
        sub="INDIA · REAL-TIME · 36 STATES · 748 DISTRICTS"
      />

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 24 }}>
        {metricsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.08)', borderRadius: 10, padding: 16 }}>
              <Skeleton height={10} width="60%" />
              <div style={{ marginTop: 12 }}><Skeleton height={32} width="70%" /></div>
              <div style={{ marginTop: 8 }}><Skeleton height={10} width="80%" /></div>
            </div>
          ))
        ) : (
          <>
            <MetricCard label="Active Outbreaks" value={metrics?.activeOutbreaks ?? 0}
              delta={`+${Math.abs((metrics?.activeOutbreaks ?? 0) - (metrics?.prevWeekActiveOutbreaks ?? 0))}`}
              deltaDir="up" accentColor="#ff3d5a" sub="vs last week" />
            <MetricCard label="Total Cases (30d)" value={(metrics?.cases30d ?? 0).toLocaleString()}
              delta="+12.4%" deltaDir="up" accentColor="#ff8c42" sub="month-on-month" />
            <MetricCard label="Recovered" value={(metrics?.recovered30d ?? 0).toLocaleString()}
              delta={`${metrics?.recoveryRate ?? 0}%`} deltaDir="down" accentColor="#39ff8f" sub="recovery rate" />
            <MetricCard label="AI Risk Score" value={`${metrics?.avgRiskScore ?? 0}/10`}
              delta="HIGH" deltaDir="up" accentColor="#7c83fd" sub="national index" />
          </>
        )}
      </div>

      {/* Trend + Disease Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card>
          <CardHeader>
            <CardTitle>Outbreak Trend — 30 Days</CardTitle>
            <CardSpacer />
            <Badge variant="live">● LIVE</Badge>
          </CardHeader>
          <CardBody>
            {trendLoading ? <Skeleton height={220} /> : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={liveTrend.length > 0 ? liveTrend : trendFormatted || []} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradCases" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff3d5a" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#ff3d5a" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradRec" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#39ff8f" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#39ff8f" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#4d7d96', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} interval={4} />
                  <YAxis tick={{ fill: '#4d7d96', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="New Cases" stroke="#ff3d5a" strokeWidth={2} fill="url(#gradCases)" dot={false} />
                  <Area type="monotone" dataKey="Recoveries" stroke="#39ff8f" strokeWidth={1.5} fill="url(#gradRec)" dot={false} strokeDasharray="4 2" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Disease Distribution</CardTitle>
            <CardSpacer />
            <Badge variant="ai">AI</Badge>
          </CardHeader>
          <CardBody>
            {diseaseLoading ? <Skeleton height={180} /> : (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={diseases} dataKey="total_cases" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2}>
                      {diseases.map((_: any, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => [Number(v).toLocaleString(), 'Cases']} contentStyle={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {diseases.slice(0, 5).map((d: any, i: number) => (
                    <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#4d7d96' }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS[i], display: 'inline-block' }} />
                      {d.disease} {d.pct}%
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      {/* State bar chart + Alerts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card>
          <CardHeader>
            <CardTitle>Top Affected States</CardTitle>
            <CardSpacer />
            <Badge variant="live">● LIVE</Badge>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={topStates.map((s: any) => ({ name: s.state_name?.slice(0,10), cases: Number(s.total_cases || 0), risk: s.highest_risk_level }))} layout="vertical" margin={{ left: -10, right: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#4d7d96', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#8eafc0', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} width={70} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="cases" radius={[0, 4, 4, 0]}>
                  {topStates.map((s: any, i: number) => (
                    <Cell key={i} fill={riskColor[s.highest_risk_level] || '#00e5ff'} fillOpacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Alerts</CardTitle>
            <CardSpacer />
            <span style={{ fontSize: 10, color: '#00e5ff', cursor: 'pointer', fontFamily: 'IBM Plex Mono' }}>VIEW ALL →</span>
          </CardHeader>
          <CardBody style={{ padding: '12px' }}>
            {activityLoading && liveActivity.length === 0
              ? Array.from({ length: 4 }).map((_, i) => <div key={i} style={{ marginBottom: 8 }}><Skeleton height={60} /></div>)
              : liveActivity.filter((a: any) => a.type === 'alert').slice(0, 4).map((item: any, i: number) => {
                const sev = item.severity || 'info';
                return (
                  <motion.div key={i} whileHover={{ x: 2 }}
                    style={{ ...ALERT_STYLE[sev], borderRadius: 8, padding: '10px 12px', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ width: 22, height: 22, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, flexShrink: 0, marginTop: 1, ...ICON_STYLE[sev] }}>
                        {ICON_CHAR[sev]}
                      </div>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 500, color: '#e8f4f8', marginBottom: 2 }}>{item.title}</div>
                        <div style={{ fontSize: 11, color: '#8eafc0' }}>{item.description?.slice(0, 80)}…</div>
                        <div style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginTop: 4 }}>
                          {item.state_name} · {new Date(item.created_at).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
          </CardBody>
        </Card>
      </div>

      {/* Activity Timeline */}
      <Card>
        <CardHeader><CardTitle>Activity Timeline</CardTitle><CardSpacer /><Badge variant="live">● LIVE</Badge></CardHeader>
        <CardBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {activityLoading && liveActivity.length === 0
              ? Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ marginBottom: 12 }}><Skeleton height={40} /></div>)
              : liveActivity.slice(0, 6).map((item: any, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 12, paddingBottom: 14, position: 'relative' }}>
                  {i < liveActivity.slice(0, 6).length - 1 && (
                    <div style={{ position: 'absolute', left: 11, top: 24, bottom: 0, width: 1, background: 'rgba(0,229,255,0.08)' }} />
                  )}
                  <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid #00b4cc', background: '#040d12', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, flexShrink: 0, zIndex: 1, color: '#00e5ff' }}>
                    {item.type === 'alert' ? '⚡' : '⟡'}
                  </div>
                  <div style={{ flex: 1, paddingTop: 2 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: '#e8f4f8', marginBottom: 2 }}>
                      {item.title || item.raw_text?.slice(0, 60)}
                    </div>
                    <div style={{ fontSize: 11, color: '#4d7d96' }}>
                      {item.state_name} · {item.disease_name}
                    </div>
                    <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono', color: '#4d7d96', marginTop: 3 }}>
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

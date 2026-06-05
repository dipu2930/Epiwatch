import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { predictionsApi } from '../../services/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import { PageHeader, Card, CardHeader, CardTitle, CardBody, CardSpacer, Badge, RiskPill, Skeleton } from '../ui';

export default function PredictionsPage() {
  const { on } = useWebSocket(['predictions']);
  const [livePredictions, setLivePredictions] = useState<any[]>([]);

  const { data: predictions = [], isLoading: predLoading } = useQuery({
    queryKey: ['predictions'],
    queryFn: () => predictionsApi.list({ horizon: 14 }),
    refetchInterval: 300_000,
  });

  useEffect(() => {
    if (predictions.length > 0 && livePredictions.length === 0) {
      setLivePredictions(predictions);
    }
  }, [predictions]);

  useEffect(() => {
    const unsub = on('prediction_jitter', (jittered: any[]) => {
      setLivePredictions(prev => {
        return prev.map(p => {
          const update = jittered.find((j: any) => j.id === p.id);
          if (update) {
            return { ...p, confidence: update.confidence, trend_pct: update.trend_pct || p.trend_pct };
          }
          return p;
        });
      });
    });
    return () => { if (unsub) unsub(); };
  }, [on]);

  const { data: forecast = [], isLoading: fcLoading } = useQuery({
    queryKey: ['forecast-chart'],
    queryFn: () => predictionsApi.forecastChart(),
    refetchInterval: 300_000,
  });

  const today = new Date().toISOString().slice(0, 10);

  const RISK_COLOR: Record<string, string> = {
    critical: '#ff3d5a', high: '#ff8c42', moderate: '#7c83fd', low: '#39ff8f',
  };

  return (
    <div style={{ padding: 24 }}>
      <PageHeader title="Predictive Analytics" sub="ML MODEL v3.2 · 14–30 DAY FORECASTS · CONFIDENCE INTERVALS SHOWN" />

      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <CardTitle>30-Day Outbreak Forecast — India</CardTitle>
          <CardSpacer />
          <Badge variant="ai">AI · CONFIDENCE BAND</Badge>
        </CardHeader>
        <CardBody>
          {fcLoading ? <Skeleton height={260} /> : (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={forecast} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#4d7d96', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                    axisLine={false} tickLine={false} interval={6}
                    tickFormatter={v => v?.slice(5) || ''} />
                  <YAxis tick={{ fill: '#4d7d96', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    formatter={(v: any, name: string) => [v != null ? Number(v).toLocaleString() : '—', name]}
                    labelFormatter={l => `Date: ${l}`}
                  />
                  <ReferenceLine x={today} stroke="rgba(0,229,255,0.4)" strokeDasharray="4 2"
                    label={{ value: 'TODAY', fill: '#00e5ff', fontSize: 9, fontFamily: 'IBM Plex Mono' }} />
                  {/* Confidence band */}
                  <Area dataKey="upper_ci" fill="rgba(255,140,66,0.08)" stroke="transparent" name="Upper CI" dot={false} />
                  <Area dataKey="lower_ci" fill="#040d12" stroke="transparent" name="Lower CI" dot={false} />
                  {/* Historical */}
                  <Line dataKey="actual" stroke="#00e5ff" strokeWidth={2} dot={false} name="Historical" connectNulls={false} />
                  {/* Forecast */}
                  <Line dataKey="forecast" stroke="#ff8c42" strokeWidth={2} strokeDasharray="6 3" dot={false} name="Forecast" connectNulls={false} />
                </ComposedChart>
              </ResponsiveContainer>
              <div style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', textAlign: 'right', marginTop: 6 }}>
                Shaded area = 95% confidence interval · Dashed = forecast · Solid = historical
              </div>
            </>
          )}
        </CardBody>
      </Card>

      {/* Predictions table */}
      <Card>
        <CardHeader>
          <CardTitle>State-Level Risk Predictions — Next 14 Days</CardTitle>
          <CardSpacer />
          <Badge variant="ai">AI FORECAST</Badge>
        </CardHeader>
        <CardBody style={{ padding: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['State / District', 'Disease', 'Risk Level', 'Predicted Cases', 'Confidence', 'Trend', 'Days to Peak'].map(h => (
                  <th key={h} style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid rgba(0,229,255,0.08)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {predLoading && livePredictions.length === 0
                ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}><td colSpan={7} style={{ padding: 8 }}><Skeleton height={30} /></td></tr>
                ))
                : livePredictions.map((p: any) => (
                  <motion.tr key={p.id} whileHover={{ backgroundColor: 'rgba(0,229,255,0.02)' }}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <td style={{ padding: '10px 12px', color: '#e8f4f8', fontSize: 12 }}>
                      {p.state_name}{p.district_name ? ` · ${p.district_name}` : ''}
                    </td>
                    <td style={{ padding: '10px 12px', color: '#8eafc0' }}>{p.disease_name}</td>
                    <td style={{ padding: '10px 12px' }}><RiskPill level={p.risk_level} /></td>
                    <td style={{ padding: '10px 12px', fontFamily: 'IBM Plex Mono', color: RISK_COLOR[p.risk_level] || '#8eafc0' }}>
                      +{Number(p.cases_lower_ci || 0).toLocaleString()}–{Number(p.cases_upper_ci || 0).toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 12px', fontFamily: 'IBM Plex Mono', color: '#39ff8f' }}>
                      {Math.round(Number(p.confidence || 0) * 100)}%
                    </td>
                    <td style={{ padding: '10px 12px', fontFamily: 'IBM Plex Mono', color: Number(p.trend_pct) > 0 ? '#ff3d5a' : '#39ff8f' }}>
                      {Number(p.trend_pct) > 0 ? '↑' : '↓'} {Math.abs(Math.round(Number(p.trend_pct)))}%
                    </td>
                    <td style={{ padding: '10px 12px', fontFamily: 'IBM Plex Mono', color: '#8eafc0' }}>
                      {p.days_to_peak ?? '—'} days
                    </td>
                  </motion.tr>
                ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}

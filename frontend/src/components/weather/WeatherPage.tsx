import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { weatherApi } from '../../services/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import { PageHeader, Card, CardHeader, CardTitle, CardBody, CardSpacer, MetricCard, Badge, Skeleton } from '../ui';

// Utility for Pearson R²
function calculateRSquared(data: any[], xKey: string, yKey: string) {
  if (data.length < 2) return 0;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  let n = 0;
  for (const d of data) {
    const x = Number(d[xKey]);
    const y = Number(d[yKey]);
    if (!isNaN(x) && !isNaN(y)) {
      sumX += x; sumY += y; sumXY += x * y;
      sumX2 += x * x; sumY2 += y * y;
      n++;
    }
  }
  if (n < 2) return 0;
  const num = n * sumXY - sumX * sumY;
  const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  if (den === 0) return 0;
  const r = num / den;
  return r * r;
}

export function WeatherPage() {
  const qc = useQueryClient();
  const { on } = useWebSocket(['weather']);
  const [liveCorrelation, setLiveCorrelation] = useState<any[]>([]);
  const [liveMatrix, setLiveMatrix] = useState<any[]>([]);

  const { data: correlation = [], isLoading: corrLoading } = useQuery({
    queryKey: ['weather-correlation'],
    queryFn: weatherApi.correlation,
    refetchInterval: 3600_000,
  });

  const { data: riskMatrix = [], isLoading: matrixLoading } = useQuery({
    queryKey: ['weather-risk-matrix'],
    queryFn: weatherApi.riskMatrix,
  });

  useEffect(() => {
    if (correlation.length > 0 && liveCorrelation.length === 0) {
      setLiveCorrelation(correlation);
    }
  }, [correlation]);

  useEffect(() => {
    if (riskMatrix.length > 0 && liveMatrix.length === 0) {
      setLiveMatrix(riskMatrix);
    }
  }, [riskMatrix]);

  useEffect(() => {
    const unsub = on('weather_jitter', (jittered: any[]) => {
      // Jitter correlation graph (last data point is today)
      setLiveCorrelation(prev => {
        if (prev.length === 0) return prev;
        const next = [...prev];
        const lastIdx = next.length - 1;
        const avgJitterTemp = jittered.reduce((s, w) => s + w.temperature_avg, 0) / jittered.length;
        next[lastIdx] = { ...next[lastIdx], avg_temp: Number(avgJitterTemp).toFixed(2) };
        return next;
      });

      // Refetch the risk matrix to authentically reflect the new jittered weather data
      qc.invalidateQueries({ queryKey: ['weather-risk-matrix'] });
    });
    return () => { if (unsub) unsub(); };
  }, [on, qc]);

  const rSquared = useMemo(() => {
    return calculateRSquared(liveCorrelation, 'avg_temp', 'new_cases');
  }, [liveCorrelation]);

  const RISK_COLOR: Record<string, string> = {
    'VERY HIGH': '#ff3d5a', 'HIGH': '#ff8c42', 'MODERATE': '#7c83fd', 'LOW': '#39ff8f',
  };

  return (
    <div style={{ padding: 24 }}>
      <PageHeader title="Weather Correlation" sub="CLIMATE FACTORS × DISEASE RISK ANALYSIS · UPDATED HOURLY" />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 24 }}>
        <MetricCard label="Avg Temperature" value="34.2°C" delta="+2.1°C above seasonal norm" deltaDir="up" accentColor="#ff8c42" />
        <MetricCard label="Avg Humidity" value="78%" delta="HIGH — mosquito risk zone" deltaDir="up" accentColor="#7c83fd" />
        <MetricCard label="Rainfall (7d)" value="142mm" delta="+38% above average" deltaDir="up" accentColor="#39ff8f" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card>
          <CardHeader><CardTitle>Temperature vs Case Correlation</CardTitle><CardSpacer /><Badge variant="ai">R² = {rSquared.toFixed(2)}</Badge></CardHeader>
          <CardBody>
            {corrLoading && liveCorrelation.length === 0 ? <Skeleton height={220} /> : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={liveCorrelation.slice(-30)} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#4d7d96', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} interval={5} tickFormatter={(v: string) => v?.slice(5) || ''} />
                  <YAxis yAxisId="left" tick={{ fill: '#ff8c42', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#ff3d5a', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0d1f2e', border: '1px solid rgba(0,229,255,0.15)', borderRadius: 8, fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                  <Line yAxisId="left" type="monotone" dataKey="avg_temp" stroke="#ff8c42" strokeWidth={2} dot={false} name="Avg Temp °C" />
                  <Line yAxisId="right" type="monotone" dataKey="new_cases" stroke="#ff3d5a" strokeWidth={2} dot={false} name="New Cases" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Disease × Climate Risk Matrix</CardTitle></CardHeader>
          <CardBody style={{ padding: 0 }}>
            {matrixLoading ? <Skeleton height={200} /> : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr>
                    {['Disease', 'Temp Risk', 'Humidity Risk', 'Rainfall Risk', 'Combined'].map(h => (
                      <th key={h} style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', color: '#4d7d96', padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid rgba(0,229,255,0.08)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {liveMatrix.map((row: any) => {
                    // Dynamically calculate the combined risk
                    const riskLevels = ['LOW', 'MODERATE', 'HIGH', 'VERY HIGH'];
                    const tIdx = riskLevels.indexOf(row.temp_risk);
                    const hIdx = riskLevels.indexOf(row.humidity_risk);
                    const rIdx = riskLevels.indexOf(row.rainfall_risk);
                    const maxRiskIdx = Math.max(tIdx, hIdx, rIdx);
                    const combinedRisk = riskLevels[maxRiskIdx > -1 ? maxRiskIdx : 0];

                    return (
                      <tr key={row.disease} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '9px 10px', color: '#e8f4f8' }}>{row.disease}</td>
                        <td style={{ padding: '9px 10px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: RISK_COLOR[row.temp_risk] || '#8eafc0' }}>{row.temp_risk}</td>
                        <td style={{ padding: '9px 10px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: RISK_COLOR[row.humidity_risk] || '#8eafc0' }}>{row.humidity_risk}</td>
                        <td style={{ padding: '9px 10px', fontFamily: 'IBM Plex Mono', fontSize: 10, color: RISK_COLOR[row.rainfall_risk] || '#8eafc0' }}>{row.rainfall_risk}</td>
                        <td style={{ padding: '9px 10px' }}>
                          <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: 10, fontFamily: 'IBM Plex Mono', background: `${RISK_COLOR[combinedRisk]}20`, color: RISK_COLOR[combinedRisk] || '#8eafc0', border: `1px solid ${RISK_COLOR[combinedRisk]}40` }}>{combinedRisk}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
export default WeatherPage;

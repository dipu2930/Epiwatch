import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { statesApi } from '../../services/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import { PageHeader, Card, CardHeader, CardTitle, CardBody, CardSpacer, Badge, RiskPill, Skeleton } from '../ui';

const RISK_COLOR: Record<string, string> = {
  critical: '#ff3d5a', high: '#ff8c42', moderate: '#7c83fd', low: '#39ff8f',
};

// Schematic state positions for India map (x, y, w, h)
const STATE_RECTS: Record<string, { x: number; y: number; w: number; h: number; label: string }> = {
  'Rajasthan':       { x: 70,  y: 80,  w: 100, h: 100, label: 'Rajasthan' },
  'Uttar Pradesh':   { x: 175, y: 80,  w: 110, h: 70,  label: 'Uttar Pradesh' },
  'Gujarat':         { x: 40,  y: 185, w: 90,  h: 70,  label: 'Gujarat' },
  'Maharashtra':     { x: 115, y: 190, w: 110, h: 80,  label: 'Maharashtra' },
  'Bihar':           { x: 255, y: 95,  w: 80,  h: 60,  label: 'Bihar' },
  'West Bengal':     { x: 295, y: 155, w: 70,  h: 80,  label: 'W. Bengal' },
  'Madhya Pradesh':  { x: 140, y: 155, w: 105, h: 70,  label: 'M. Pradesh' },
  'Odisha':          { x: 250, y: 220, w: 80,  h: 70,  label: 'Odisha' },
  'Andhra Pradesh':  { x: 190, y: 285, w: 100, h: 75,  label: 'Andhra Pradesh' },
  'Tamil Nadu':      { x: 180, y: 365, w: 100, h: 80,  label: 'Tamil Nadu' },
  'Karnataka':       { x: 130, y: 290, w: 90,  h: 80,  label: 'Karnataka' },
  'Delhi':           { x: 185, y: 62,  w: 40,  h: 30,  label: 'Delhi' },
  'Punjab':          { x: 100, y: 45,  w: 82,  h: 40,  label: 'Punjab' },
  'Assam':           { x: 330, y: 80,  w: 60,  h: 50,  label: 'Assam' },
  'Kerala':          { x: 145, y: 380, w: 60,  h: 80,  label: 'Kerala' },
  'Jharkhand':       { x: 270, y: 155, w: 65,  h: 55,  label: 'Jharkhand' },
};

export default function MapPage() {
  const [selectedState, setSelectedState] = useState<string | null>('Maharashtra');
  const [liveOffsets, setLiveOffsets] = useState<Record<string, number>>({});
  const qc = useQueryClient();
  const { on } = useWebSocket(['*']);

  const { data: states = [], isLoading: statesLoading } = useQuery({
    queryKey: ['states-summary'],
    queryFn: statesApi.list,
    refetchInterval: 30_000,
  });

  const selectedStateData = states.find((s: any) => s.name === selectedState);

  const { data: districts = [], isLoading: distLoading } = useQuery({
    queryKey: ['districts', selectedStateData?.id],
    queryFn: () => statesApi.districts(selectedStateData!.id),
    enabled: !!selectedStateData?.id,
  });

  // Hook into live websocket telemetry to increment state counters
  useEffect(() => {
    const unsub = on('live_tick', (tick: any) => {
      const newCases = tick['New Cases'];
      if (!newCases) return;
      
      // Randomly allocate this global tick heartbeat to an active state
      const stateKeys = Object.keys(STATE_RECTS);
      const randomTarget = stateKeys[Math.floor(Math.random() * stateKeys.length)];
      
      setLiveOffsets((prev) => ({
        ...prev,
        [randomTarget]: (prev[randomTarget] || 0) + newCases
      }));
    });
    
    return () => { if (unsub) unsub(); };
  }, [on]);

  function getRiskForState(name: string): string {
    const s = states.find((s: any) => s.name === name);
    return s?.highest_risk_level || 'low';
  }

  function getCasesForState(name: string): number {
    const s = states.find((s: any) => s.name === name);
    const base = Number(s?.total_cases || 0);
    const offset = liveOffsets[name] || 0;
    return base + offset;
  }

  return (
    <div style={{ padding: 24 }}>
      <PageHeader title="India Disease Map" sub="CLICK A STATE TO VIEW DISTRICT-LEVEL DATA" />

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Map */}
        <Card>
          <CardHeader>
            <CardTitle>Outbreak Intensity Heatmap</CardTitle>
            <CardSpacer />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
              <Badge variant="live">● LIVE SENSORS</Badge>
            </motion.div>
          </CardHeader>
          <CardBody style={{ padding: 0 }}>
            <div style={{ background: '#071620', position: 'relative', minHeight: 380 }}>
              <svg viewBox="0 0 420 480" style={{ width: '100%', height: 380 }}>
                {Object.entries(STATE_RECTS).map(([name, rect]) => {
                  const risk = getRiskForState(name);
                  const cases = getCasesForState(name);
                  const hasLiveIncrement = liveOffsets[name] && liveOffsets[name] > 0;
                  const color = RISK_COLOR[risk] || '#4d7d96';
                  const isSelected = selectedState === name;
                  const textColor = ['low', 'monitoring'].includes(risk) ? '#040d12' : 'white';
                  
                  return (
                    <g key={name} style={{ cursor: 'pointer' }} onClick={() => setSelectedState(name)}>
                      <rect
                        x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={8}
                        fill={color} opacity={isSelected ? 1 : 0.72}
                        stroke={hasLiveIncrement ? '#00e5ff' : (isSelected ? 'white' : 'transparent')} 
                        strokeWidth={hasLiveIncrement || isSelected ? 2 : 0}
                        style={{ transition: 'all 0.3s' }}
                      />
                      <text
                        x={rect.x + rect.w / 2} y={rect.y + rect.h / 2 - 4}
                        textAnchor="middle" style={{ fontSize: 8, fill: textColor, fontFamily: 'IBM Plex Mono', pointerEvents: 'none' }}>
                        {rect.label}
                      </text>
                      {cases > 0 && (
                        <text
                          x={rect.x + rect.w / 2} y={rect.y + rect.h / 2 + 8}
                          textAnchor="middle" style={{ fontSize: 7, fontWeight: hasLiveIncrement ? 800 : 400, fill: hasLiveIncrement ? '#00e5ff' : textColor, fontFamily: 'IBM Plex Mono', opacity: 1, pointerEvents: 'none' }}>
                          {cases.toLocaleString()}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Legend */}
              <div style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(4,13,18,0.9)', border: '1px solid rgba(0,229,255,0.1)', borderRadius: 6, padding: '8px 10px' }}>
                <div style={{ fontSize: 9, fontFamily: 'IBM Plex Mono', color: '#4d7d96', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>Outbreak Level</div>
                {Object.entries(RISK_COLOR).map(([risk, color]) => (
                  <div key={risk} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: '#8eafc0', marginBottom: 3 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
                    {risk.charAt(0).toUpperCase() + risk.slice(1)}
                  </div>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Right panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* State detail */}
          <Card>
            <CardHeader>
              <CardTitle>{selectedState ? `${selectedState} — Detail` : 'Select a State'}</CardTitle>
            </CardHeader>
            <CardBody>
              {!selectedState && (
                <div style={{ color: '#4d7d96', fontSize: 12, fontFamily: 'IBM Plex Mono', textAlign: 'center', padding: '20px 0' }}>
                  Click a state on the map
                </div>
              )}
              {selectedState && selectedStateData && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 4 }}>TOTAL CASES</div>
                      <div style={{ fontSize: 22, fontFamily: 'Syne, sans-serif', fontWeight: 700, color: RISK_COLOR[selectedStateData.highest_risk_level] || '#00e5ff' }}>
                        {Number(selectedStateData.total_cases || 0).toLocaleString()}
                      </div>
                    </div>
                    <RiskPill level={selectedStateData.highest_risk_level || 'low'} />
                  </div>

                  <div style={{ fontSize: 10, color: '#4d7d96', fontFamily: 'IBM Plex Mono', marginBottom: 8 }}>DISTRICT BREAKDOWN</div>
                  {distLoading
                    ? Array.from({ length: 4 }).map((_, i) => <div key={i} style={{ marginBottom: 8 }}><Skeleton height={30} /></div>)
                    : districts.slice(0, 6).map((d: any) => {
                      const pct = selectedStateData.total_cases > 0
                        ? Math.round((d.total_cases / selectedStateData.total_cases) * 100) : 0;
                      const risk = d.risk_level || 'low';
                      return (
                        <div key={d.id} style={{ marginBottom: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                            <span style={{ fontSize: 12, color: '#e8f4f8', flex: 1 }}>{d.name}</span>
                            <span style={{ fontSize: 11, fontFamily: 'IBM Plex Mono', color: RISK_COLOR[risk] }}>
                              {Number(d.total_cases || 0).toLocaleString()}
                            </span>
                          </div>
                          <div style={{ height: 4, background: '#071620', borderRadius: 2 }}>
                            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }}
                              style={{ height: 4, borderRadius: 2, background: RISK_COLOR[risk] }} />
                          </div>
                        </div>
                      );
                    })}
                </>
              )}
            </CardBody>
          </Card>

          {/* Top states grid */}
          <Card>
            <CardHeader><CardTitle>Top Affected States</CardTitle></CardHeader>
            <CardBody style={{ padding: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {statesLoading
                  ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={60} />)
                  : states.slice(0, 6).map((s: any) => (
                    <motion.div key={s.id} whileHover={{ scale: 1.02 }} onClick={() => setSelectedState(s.name)}
                      style={{ background: selectedState === s.name ? 'rgba(0,229,255,0.06)' : '#071620', border: `1px solid ${selectedState === s.name ? 'rgba(0,229,255,0.2)' : 'rgba(0,229,255,0.08)'}`, borderRadius: 7, padding: '10px 12px', cursor: 'pointer' }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: '#e8f4f8', marginBottom: 4 }}>{s.name}</div>
                      <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 500, color: RISK_COLOR[s.highest_risk_level] || '#4d7d96' }}>
                        {Number(s.total_cases || 0).toLocaleString()}
                      </div>
                      <div style={{ fontSize: 10, color: '#4d7d96', marginTop: 2 }}>{s.highest_risk_level || 'Monitoring'}</div>
                    </motion.div>
                  ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

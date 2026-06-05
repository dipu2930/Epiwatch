import { query, queryOne } from '../config/database.js';
import { logger } from '../utils/logger.js';

export interface ForecastPoint {
  date: string;
  actual: number | null;
  forecast: number | null;
  lower_ci: number | null;
  upper_ci: number | null;
}

export interface PredictionResult {
  state_id: number;
  disease_id: number;
  horizon_days: number;
  predicted_cases: number;
  cases_lower_ci: number;
  cases_upper_ci: number;
  risk_level: string;
  confidence: number;
  trend_pct: number;
  days_to_peak: number;
}

class MLService {
  private readonly MODEL_VERSION = '4.0-ENSEMBLE';

  // 1. Simple exponential smoothing + trend (Holt's method)
  private holtSmoothing(data: number[], alpha = 0.35, beta = 0.15): number[] {
    if (data.length === 0) return [];
    let level = data[0];
    let trend = data.length > 1 ? data[1] - data[0] : 0;
    const smoothed = [level];

    for (let i = 1; i < data.length; i++) {
      const prevLevel = level;
      level = alpha * data[i] + (1 - alpha) * (level + trend);
      trend = beta * (level - prevLevel) + (1 - beta) * trend;
      smoothed.push(level);
    }
    return smoothed;
  }

  // 2. Base Holt Forecast
  private holtForecast(smoothed: number[], horizon: number): number[] {
    if (smoothed.length === 0) return Array(horizon).fill(0);
    const lastVal = smoothed[smoothed.length - 1];
    const lastTrend = smoothed.length > 1 ? smoothed[smoothed.length - 1] - smoothed[smoothed.length - 2] : 0;

    const forecasted: number[] = [];
    let val = lastVal;
    let trend = lastTrend;

    for (let i = 0; i < horizon; i++) {
      const damping = Math.pow(0.85, i + 1); // Aggressive trend damping
      val = val + trend * damping;
      trend = trend * damping;
      const seasonal = 1 + 0.08 * Math.sin((i / 7) * 2 * Math.PI); // Weekly reporting seasonality
      forecasted.push(Math.max(0, val * seasonal));
    }
    return forecasted;
  }

  // 3. Discrete SIR (Susceptible-Infectious-Recovered) Epidemic Model Simulation
  private simulateSIR(historical: number[], horizon: number, popEstimate = 5000000): number[] {
    if (historical.length === 0) return Array(horizon).fill(0);

    const N = popEstimate;
    const recentAvg = historical.slice(-7).reduce((a, b) => a + b, 0) / Math.min(historical.length, 7);
    let I = Math.max(1, historical.slice(-14).reduce((a, b) => a + b, 0)); // Active cases
    let R = historical.reduce((a, b) => a + b, 0) - I;
    let S = N - I - R;

    let gamma = 1 / 10; // 10 days recovery period avg
    let beta = 0.25; // Default R0 ~ 2.5

    // Dynamic Beta estimation via growth mapping
    const recent = historical.slice(-14);
    if (recent.length > 5 && recent[0] > 0) {
      const growthRatio = recent[recent.length - 1] / Math.max(1, recent[0]);
      const avgDailyGrowth = Math.pow(growthRatio, 1 / (recent.length - 1));
      beta = Math.max(0.05, Math.min(1.2, Math.log(Math.max(1.05, avgDailyGrowth)) + gamma));
    }

    const forecasted: number[] = [];
    for (let t = 0; t < horizon; t++) {
      const newInfections = (beta * I * S) / N;
      const newRecoveries = gamma * I;

      S = Math.max(0, S - newInfections);
      I = Math.max(0, I + newInfections - newRecoveries);
      R = Math.min(N, R + newRecoveries);

      // Introduce noise buffer
      const periodicNoise = 1 + (Math.sin(t * (Math.PI * 2 / 7)) * 0.05); 
      forecasted.push(Math.max(0, newInfections * periodicNoise));
    }

    return forecasted;
  }

  // 4. Final Ensemble Forecaster combining Holt and SIR
  private predictEnsemble(values: number[], smoothed: number[], horizon: number): number[] {
    const holt = this.holtForecast(smoothed, horizon);
    const sir = this.simulateSIR(values, horizon);
    
    // Weight parameters based on horizon
    return holt.map((val, idx) => {
      // SIR becomes heavily weighted over time as statistical smoothing breaks down
      const sirWeight = Math.min(0.85, 0.3 + (idx * 0.02)); 
      const holtWeight = 1 - sirWeight;
      return Math.round((val * holtWeight) + (sir[idx] * sirWeight));
    });
  }

  private computeCI(forecasted: number[], confidence = 0.95): { lower: number[]; upper: number[] } {
    const z = confidence >= 0.99 ? 2.576 : confidence >= 0.95 ? 1.96 : 1.645;
    return {
      lower: forecasted.map((v, i) => Math.max(0, Math.round(v - z * Math.sqrt(v) * (1 + i * 0.05)))),
      upper: forecasted.map((v, i) => Math.round(v + z * Math.sqrt(v) * (1 + i * 0.05))),
    };
  }

  private getRiskLevel(cases: number, trend: number): string {
    if (cases > 2000 || trend > 200) return 'critical';
    if (cases > 500 || trend > 80) return 'high';
    if (cases > 100 || trend > 20) return 'moderate';
    return 'low';
  }

  async generateForecast(state_id?: number, disease_id?: number): Promise<ForecastPoint[]> {
    // Get historical data
    const conds = ['1=1'];
    const params: any[] = [];
    let pi = 1;
    if (state_id) { conds.push(`or2.state_id = $${pi++}`); params.push(state_id); }
    if (disease_id) { conds.push(`or2.disease_id = $${pi++}`); params.push(disease_id); }

    const historical = await query<any>(`
      SELECT report_date::text AS date, SUM(new_cases) AS cases
      FROM outbreak_reports or2
      WHERE ${conds.join(' AND ')}
        AND report_date >= CURRENT_DATE - 45
      GROUP BY report_date
      ORDER BY report_date ASC
    `, params);

    const values = historical.map(h => Number(h.cases));
    const smoothed = this.holtSmoothing(values);
    const forecasted = this.predictEnsemble(values, smoothed, 30);
    const { lower, upper } = this.computeCI(forecasted);

    const result: ForecastPoint[] = [
      ...historical.map(h => ({
        date: h.date,
        actual: Number(h.cases),
        forecast: null,
        lower_ci: null,
        upper_ci: null,
      })),
    ];

    const lastDate = historical.length > 0
      ? new Date(historical[historical.length - 1].date)
      : new Date();

    for (let i = 0; i < 30; i++) {
      const d = new Date(lastDate);
      d.setDate(d.getDate() + i + 1);
      result.push({
        date: d.toISOString().slice(0, 10),
        actual: null,
        forecast: forecasted[i],
        lower_ci: lower[i],
        upper_ci: upper[i],
      });
    }

    return result;
  }

  async runPredictions(): Promise<{ inserted: number; errors: number }> {
    let inserted = 0;
    let errors = 0;

    try {
      // Get all active state+disease combos
      const combos = await query<any>(`
        SELECT DISTINCT or2.state_id, or2.disease_id
        FROM outbreak_reports or2
        WHERE or2.is_active = true AND or2.report_date >= CURRENT_DATE - 30
      `);

      for (const combo of combos) {
        try {
          const { state_id, disease_id } = combo;

          const hist = await query<any>(`
            SELECT SUM(new_cases) AS cases
            FROM outbreak_reports
            WHERE state_id = $1 AND disease_id = $2
              AND report_date >= CURRENT_DATE - 30
            GROUP BY report_date ORDER BY report_date ASC
          `, [state_id, disease_id]);

          const values = hist.map(h => Number(h.cases));
          if (values.length < 3) continue;

          const smoothed = this.holtSmoothing(values);
          for (const horizon of [14, 30]) {
            const forecasted = this.predictEnsemble(values, smoothed, horizon);
            const { lower, upper } = this.computeCI(forecasted, 0.95);

            const predCases = forecasted[horizon - 1] || 0;
            const trend = values.length > 1
              ? ((values[values.length - 1] - values[0]) / Math.max(values[0], 1)) * 100
              : 0;
            const risk = this.getRiskLevel(predCases, trend);
            const confidence = Math.min(0.95, 0.60 + values.length * 0.02);
            const daysTopeak = forecasted.indexOf(Math.max(...forecasted)) + 1;

            await query(`
              INSERT INTO predictions
                (state_id, disease_id, model_version, prediction_date, horizon_days,
                 predicted_cases, cases_lower_ci, cases_upper_ci, risk_level,
                 confidence, trend_pct, days_to_peak)
              VALUES ($1,$2,$3,CURRENT_DATE,$4,$5,$6,$7,$8,$9,$10,$11)
              ON CONFLICT DO NOTHING
            `, [
              state_id, disease_id, this.MODEL_VERSION, horizon,
              predCases, lower[horizon - 1], upper[horizon - 1],
              risk, confidence, Math.round(trend * 10) / 10, daysTopeak,
            ]);
            inserted++;
          }
        } catch (err) {
          logger.error(`Prediction error for combo ${combo.state_id}/${combo.disease_id}:`, err);
          errors++;
        }
      }

      logger.info(`ML: Predictions run — ${inserted} inserted, ${errors} errors`);
      return { inserted, errors };
    } catch (err) {
      logger.error('runPredictions failed:', err);
      return { inserted, errors: errors + 1 };
    }
  }
}

export const mlService = new MLService();

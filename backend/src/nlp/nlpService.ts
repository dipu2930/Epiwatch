import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';

// Disease keyword dictionary per language
const DISEASE_KEYWORDS: Record<string, { disease_code: string; keywords: string[]; weight: number }[]> = {
  en: [
    { disease_code: 'DEN', keywords: ['dengue', 'dengue fever', 'breakbone', 'thrombocytopenia', 'platelet'], weight: 1.0 },
    { disease_code: 'MAL', keywords: ['malaria', 'plasmodium', 'falciparum', 'vivax', 'antimalarial'], weight: 1.0 },
    { disease_code: 'CHO', keywords: ['cholera', 'rice water stool', 'vibrio cholerae', 'watery diarrhea', 'acute diarrheal'], weight: 1.0 },
    { disease_code: 'TYP', keywords: ['typhoid', 'enteric fever', 'salmonella typhi', 'typhoid mary'], weight: 1.0 },
    { disease_code: 'FLU', keywords: ['influenza', 'flu', 'h1n1', 'h3n2', 'swine flu', 'seasonal flu', 'ili'], weight: 0.9 },
    { disease_code: 'ENC', keywords: ['encephalitis', 'japanese encephalitis', 'brain fever', 'je virus', 'convulsion fever'], weight: 1.0 },
    { disease_code: 'HEP', keywords: ['hepatitis', 'jaundice', 'liver damage', 'yellow eyes'], weight: 1.0 },
    { disease_code: 'LEP', keywords: ['leptospirosis', 'rat fever', 'wading water'], weight: 1.0 },
    { disease_code: 'COV', keywords: ['covid', 'covid-19', 'coronavirus', 'sars-cov-2', 'pandemic'], weight: 1.0 },
    { disease_code: 'TB', keywords: ['tuberculosis', 'tb', 'coughing blood', 'persistent cough'], weight: 1.0 },
  ],
  hi: [
    { disease_code: 'DEN', keywords: ['डेंगू', 'डेंगू बुखार', 'डेंगी', 'प्लेटलेट कम'], weight: 1.0 },
    { disease_code: 'MAL', keywords: ['मलेरिया', 'मच्छर बुखार', 'पैलुडिज्म'], weight: 1.0 },
    { disease_code: 'CHO', keywords: ['हैजा', 'कॉलरा', 'दस्त उल्टी', 'पानी जैसा दस्त'], weight: 1.0 },
    { disease_code: 'TYP', keywords: ['टाइफाइड', 'मोतीझरा', 'टायफायड'], weight: 1.0 },
    { disease_code: 'FLU', keywords: ['इन्फ्लुएंजा', 'फ्लू', 'स्वाइन फ्लू', 'बुखार खांसी'], weight: 0.9 },
  ],
  ta: [
    { disease_code: 'DEN', keywords: ['டெங்கு', 'டெங்கு காய்ச்சல்'], weight: 1.0 },
    { disease_code: 'MAL', keywords: ['மலேரியா', 'காய்ச்சல்'], weight: 0.8 },
    { disease_code: 'CHO', keywords: ['காலரா', 'வாந்தி பேதி'], weight: 1.0 },
  ],
  bn: [
    { disease_code: 'DEN', keywords: ['ডেঙ্গু', 'ডেঙ্গু জ্বর'], weight: 1.0 },
    { disease_code: 'MAL', keywords: ['ম্যালেরিয়া', 'জ্বর'], weight: 0.8 },
    { disease_code: 'CHO', keywords: ['কলেরা', 'ডায়রিয়া'], weight: 1.0 },
  ],
  te: [
    { disease_code: 'DEN', keywords: ['డెంగూ', 'డెంగూ జ్వరం'], weight: 1.0 },
    { disease_code: 'MAL', keywords: ['మలేరియా'], weight: 1.0 },
  ],
  pa: [
    { disease_code: 'DEN', keywords: ['ਡੇਂਗੂ', 'ਡੇਂਗੂ ਬੁਖਾਰ'], weight: 1.0 },
    { disease_code: 'MAL', keywords: ['ਮਲੇਰੀਆ'], weight: 1.0 },
  ],
};

// Outbreak signal keywords (high urgency amplifiers)
const OUTBREAK_AMPLIFIERS = [
  'outbreak', 'epidemic', 'surge', 'cluster', 'spike', 'flood', 'emergency', 'crisis',
  'deaths', 'hospitalized', 'ICU', 'quarantine', 'containment', 'alert',
  'आपदा', 'महामारी', 'अस्पताल', 'मौत', 'संकट',
];

const GEO_KEYWORDS: Record<string, number> = {
  'Maharashtra': 1, 'Pune': 1, 'Mumbai': 1, 'Delhi': 9, 'West Bengal': 3,
  'Kolkata': 3, 'Tamil Nadu': 4, 'Chennai': 4, 'Odisha': 10, 'Rajasthan': 6,
  'Gujarat': 5, 'Uttar Pradesh': 2, 'Gorakhpur': 2, 'Bihar': 11, 'Karnataka': 8,
  'महाराष्ट्र': 1, 'दिल्ली': 9, 'राजस्थान': 6, 'उत्तर प्रदेश': 2,
  'পশ্চিমবঙ্গ': 3, 'কলকাতা': 3,
};

export interface NLPAnalysisResult {
  relevance_score: number;
  detected_diseases: string[];
  detected_state_id: number | null;
  keywords_found: string[];
  language: string;
  is_outbreak_signal: boolean;
  confidence_reason: string;
}

class NLPService {
  async analyze(text: string, language = 'en', source = 'manual'): Promise<NLPAnalysisResult> {
    const lowerText = text.toLowerCase();
    const keywords_found: string[] = [];
    const detected_diseases: string[] = [];
    let base_score = 0;
    let detected_state_id: number | null = null;

    // Check disease keywords for this language (+ English always)
    const langDicts = [DISEASE_KEYWORDS[language] || [], DISEASE_KEYWORDS['en'] || []];
    for (const dict of langDicts) {
      for (const entry of dict) {
        for (const kw of entry.keywords) {
          if (lowerText.includes(kw.toLowerCase())) {
            keywords_found.push(kw);
            base_score += 0.2 * entry.weight;
            if (!detected_diseases.includes(entry.disease_code)) {
              detected_diseases.push(entry.disease_code);
            }
          }
        }
      }
    }

    // Check amplifiers
    let amplifier_bonus = 0;
    for (const amp of OUTBREAK_AMPLIFIERS) {
      if (lowerText.includes(amp.toLowerCase())) {
        amplifier_bonus += 0.1;
        keywords_found.push(amp);
      }
    }

    // Geo detection
    for (const [geo, state_id] of Object.entries(GEO_KEYWORDS)) {
      if (text.includes(geo)) {
        detected_state_id = state_id;
        base_score += 0.1;
        break;
      }
    }

    // Source weight
    const sourceWeights: Record<string, number> = {
      who: 1.3, government: 1.2, report: 1.15, news: 1.1, social: 0.9
    };
    const sourceWeight = sourceWeights[source] || 1.0;

    const raw_score = Math.min((base_score + amplifier_bonus) * sourceWeight, 1.0);
    const relevance_score = Math.round(raw_score * 1000) / 1000;

    const is_outbreak_signal = relevance_score >= 0.65 && detected_diseases.length > 0;

    let confidence_reason = 'No significant disease keywords detected.';
    if (detected_diseases.length > 0) {
      confidence_reason = `Detected: ${detected_diseases.join(', ')}. `;
      if (amplifier_bonus > 0) confidence_reason += `Outbreak amplifiers found. `;
      if (detected_state_id) confidence_reason += `Geographic match: state ${detected_state_id}.`;
    }

    return {
      relevance_score,
      detected_diseases,
      detected_state_id,
      keywords_found: [...new Set(keywords_found)],
      language,
      is_outbreak_signal,
      confidence_reason,
    };
  }

  async processAndStore(
    rawText: string,
    source: 'news' | 'social' | 'report' | 'who' | 'government',
    language: string,
    sourceName: string,
    sourceUrl?: string,
    publishedAt?: Date
  ): Promise<void> {
    try {
      const analysis = await this.analyze(rawText, language, source);

      // Look up disease id
      let disease_id: number | null = null;
      if (analysis.detected_diseases.length > 0) {
        const dis = await query<any>(
          `SELECT id FROM diseases WHERE code = $1 LIMIT 1`,
          [analysis.detected_diseases[0]]
        );
        if (dis[0]) disease_id = dis[0].id;
      }

      await query(`
        INSERT INTO nlp_signals
          (source, source_url, source_name, raw_text, language, keywords,
           state_id, disease_id, relevance_score, alert_triggered, published_at, is_processed, processed_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true,NOW())
      `, [
        source, sourceUrl, sourceName, rawText, language,
        analysis.keywords_found, analysis.detected_state_id, disease_id,
        analysis.relevance_score, analysis.is_outbreak_signal,
        publishedAt || new Date(),
      ]);

      if (analysis.is_outbreak_signal && analysis.relevance_score >= 0.75) {
        logger.warn(`🔔 NLP Alert triggered: score=${analysis.relevance_score}, diseases=${analysis.detected_diseases.join(',')}`);
      }
    } catch (err) {
      logger.error('NLP processAndStore error:', err);
    }
  }

  // Simulate ingesting news feed
  async ingestMockFeed(): Promise<void> {
    const locations = ['Mumbai', 'Pune', 'Delhi', 'Kolkata', 'Chennai', 'Rajasthan', 'Gorakhpur', 'Odisha', 'Gujarat', 'Kerala', 'Assam'];
    const diseasesEn = ['Dengue', 'Malaria', 'Cholera', 'Typhoid', 'Influenza', 'Encephalitis', 'Hepatitis', 'Leptospirosis', 'COVID-19', 'Tuberculosis'];
    const amplifiersEn = ['outbreak', 'cluster', 'surge', 'spike', 'emergency', 'alert', 'crisis'];
    const languages = [
      { lang: 'en', name: 'Times of India', source: 'news' as const },
      { lang: 'en', name: 'WHO India', source: 'who' as const },
      { lang: 'en', name: 'IDSP India', source: 'report' as const },
      { lang: 'hi', name: 'Twitter India', source: 'social' as const },
      { lang: 'ta', name: 'Facebook Tamil', source: 'social' as const },
      { lang: 'bn', name: 'News18 Bengali', source: 'news' as const },
    ];

    const pick = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
    
    // Some pre-defined local language snippets
    const localSnippets: Record<string, string[]> = {
      hi: ['डेंगू बुखार से परेशान हैं', 'मलेरिया के मामले बढ़ रहे हैं', 'हैजा फैलने की खबर', 'फ्लू के मरीज बढ़े'],
      ta: ['டெங்கு காய்ச்சல் சென்னையில் அதிகரிக்கிறது', 'மலேரியா பாதிப்பு', 'காலரா குறித்த எச்சரிக்கை'],
      bn: ['ডেঙ্গু জ্বর ভয়াবহ রূপ নিচ্ছে', 'ম্যালেরিয়া রোগী বাড়ছে', 'কলেরা ছড়াচ্ছে'],
    };

    const generateText = (locale: string) => {
      const loc = pick(locations);
      if (locale === 'en') {
        const dis = pick(diseasesEn);
        const amp = pick(amplifiersEn);
        return `${loc} local authorities confirm a ${dis} ${amp}. Hospitals are seeing increasing patients today.`;
      } else {
        const snip = pick(localSnippets[locale] || localSnippets['hi']);
        return `${loc}: ${snip} - प्रशासन अलर्ट पर है।`; // mixed snippet
      }
    };

    // Pick 1 to 3 random signals to ingest per tick
    const numToIngest = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < numToIngest; i++) {
        const platform = pick(languages);
        const text = generateText(platform.lang);
        await this.processAndStore(text, platform.source, platform.lang, platform.name);
    }
    
    logger.info(`NLP: Ingested ${numToIngest} mock articles`);
  }
}

export const nlpService = new NLPService();

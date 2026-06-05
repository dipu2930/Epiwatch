-- ============================================================
-- EpiWatch Seed Data
-- Run after schema.sql
-- ============================================================

-- Default admin user (password: Admin@123)
INSERT INTO users (email, name, password_hash, role, organization, designation) VALUES
('admin@epiwatch.gov.in', 'Dr. Ananya Kumar', '$2a$12$RMkPGIzNB.DZYDYahyDkVukA5lTGrRXVCeMdqQ1im044.M1QHl9RW', 'admin', 'Ministry of Health & Family Welfare', 'Director, Disease Surveillance'),
('analyst@epiwatch.gov.in', 'Dr. Rajan Mehta', '$2a$12$RMkPGIzNB.DZYDYahyDkVukA5lTGrRXVCeMdqQ1im044.M1QHl9RW', 'analyst', 'ICMR', 'Senior Epidemiologist'),
('viewer@epiwatch.gov.in', 'Dr. Priya Singh', '$2a$12$RMkPGIzNB.DZYDYahyDkVukA5lTGrRXVCeMdqQ1im044.M1QHl9RW', 'viewer', 'WHO India', 'Public Health Consultant');

-- States (major 20 for seed)
INSERT INTO states (code, name, region, population, latitude, longitude) VALUES
('MH', 'Maharashtra', 'West', 126400000, 19.7515, 75.7139),
('UP', 'Uttar Pradesh', 'North', 237882725, 26.8467, 80.9462),
('WB', 'West Bengal', 'East', 99609303, 22.9868, 87.8550),
('TN', 'Tamil Nadu', 'South', 83697770, 11.1271, 78.6569),
('GJ', 'Gujarat', 'West', 70400153, 22.2587, 71.1924),
('RJ', 'Rajasthan', 'North', 83596177, 27.0238, 74.2179),
('MP', 'Madhya Pradesh', 'Central', 85358965, 23.4734, 77.9470),
('KA', 'Karnataka', 'South', 67562686, 15.3173, 75.7139),
('DL', 'Delhi', 'North', 32941309, 28.6139, 77.2090),
('OD', 'Odisha', 'East', 46356334, 20.9517, 85.0985),
('BR', 'Bihar', 'East', 128500364, 25.0961, 85.3131),
('KL', 'Kerala', 'South', 35699443, 10.8505, 76.2711),
('AS', 'Assam', 'Northeast', 35607039, 26.2006, 92.9376),
('HP', 'Himachal Pradesh', 'North', 7451955, 31.1048, 77.1734),
('PB', 'Punjab', 'North', 30141373, 31.1471, 75.3412),
('HR', 'Haryana', 'North', 28900667, 29.0588, 76.0856),
('JH', 'Jharkhand', 'East', 38593948, 23.6102, 85.2799),
('AP', 'Andhra Pradesh', 'South', 54000000, 15.9129, 79.7400),
('TS', 'Telangana', 'South', 39000000, 17.1232, 79.2088),
('CH', 'Chhattisgarh', 'Central', 30000000, 21.2787, 81.8661);

-- Districts (sample per state)
INSERT INTO districts (state_id, code, name, population, latitude, longitude) VALUES
-- Maharashtra
(1, 'MH-PUNE', 'Pune', 9426959, 18.5204, 73.8567),
(1, 'MH-MUM', 'Mumbai', 20667656, 19.0760, 72.8777),
(1, 'MH-NAS', 'Nashik', 6109052, 20.0059, 73.7897),
(1, 'MH-NAG', 'Nagpur', 4653570, 21.1458, 79.0882),
(1, 'MH-AUR', 'Aurangabad', 3714192, 19.8762, 75.3433),
-- Uttar Pradesh
(2, 'UP-GKP', 'Gorakhpur', 4439895, 26.7606, 83.3732),
(2, 'UP-LKO', 'Lucknow', 5747358, 26.8467, 80.9462),
(2, 'UP-VNS', 'Varanasi', 3682194, 25.3176, 82.9739),
(2, 'UP-AGR', 'Agra', 4418797, 27.1767, 78.0081),
-- West Bengal
(3, 'WB-KOL', 'Kolkata', 14112536, 22.5726, 88.3639),
(3, 'WB-N24', 'North 24 Parganas', 10082852, 22.8533, 88.3832),
(3, 'WB-HWR', 'Howrah', 4841638, 22.5958, 88.2636),
(3, 'WB-MSD', 'Murshidabad', 7103807, 24.1769, 88.2831),
-- Tamil Nadu
(4, 'TN-CHE', 'Chennai', 10971108, 13.0827, 80.2707),
(4, 'TN-COI', 'Coimbatore', 3603023, 11.0168, 76.9558),
(4, 'TN-MDU', 'Madurai', 3038252, 9.9252, 78.1198),
-- Gujarat
(5, 'GJ-AMD', 'Ahmedabad', 8059045, 23.0225, 72.5714),
(5, 'GJ-SUR', 'Surat', 7784276, 21.1702, 72.8311),
-- Rajasthan
(6, 'RJ-JAI', 'Jaipur', 6664406, 26.9124, 75.7873),
(6, 'RJ-JDH', 'Jodhpur', 3685681, 26.2389, 73.0243),
-- Delhi
(9, 'DL-SDH', 'South Delhi', 2731929, 28.5562, 77.2410),
(9, 'DL-EDH', 'East Delhi', 1709346, 28.6280, 77.2960),
-- Odisha
(10, 'OD-KRP', 'Koraput', 1376934, 18.8135, 82.7139),
(10, 'OD-MLK', 'Malkangiri', 613192, 18.3489, 81.8882),
(10, 'OD-SND', 'Sundargarh', 2093437, 22.1167, 84.0333);

-- Diseases
INSERT INTO diseases (code, name, type, category, incubation_days_min, incubation_days_max, icd10_code, keywords) VALUES
('DEN', 'Dengue Fever', 'dengue', 'vector-borne', 4, 10, 'A90', ARRAY['dengue','dengue fever','viral fever','breakbone','thrombocytopenia','डेंगू','डेंगू बुखार']),
('MAL', 'Malaria', 'malaria', 'vector-borne', 7, 30, 'B54', ARRAY['malaria','plasmodium','falciparum','vivax','चिकनगुनिया','मलेरिया','paludism']),
('CHO', 'Cholera', 'cholera', 'water-borne', 1, 5, 'A00', ARRAY['cholera','rice water','vibrio','हैजा','दस्त','vomiting','diarrhea','watery stool']),
('TYP', 'Typhoid', 'typhoid', 'food-water-borne', 7, 21, 'A01.0', ARRAY['typhoid','enteric fever','salmonella','टाइफाइड','paratyphoid','fever']),
('FLU', 'Influenza', 'influenza', 'airborne', 1, 4, 'J11', ARRAY['influenza','flu','H1N1','H3N2','swine flu','seasonal flu','इन्फ्लुएंजा']),
('ENC', 'Japanese Encephalitis', 'encephalitis', 'vector-borne', 5, 15, 'A83.0', ARRAY['encephalitis','JE','brain fever','दिमागी बुखार','japanese encephalitis','convulsion']),
('HEP', 'Hepatitis A', 'hepatitis', 'food-water-borne', 15, 50, 'B15', ARRAY['hepatitis','jaundice','पीलिया','liver','hepatitis A','HAV']),
('LEP', 'Leptospirosis', 'leptospirosis', 'zoonotic', 2, 30, 'A27', ARRAY['leptospirosis','weil disease','rat fever','leptospira','flood fever']),
('UNK', 'Unknown Pathogen', 'unknown', 'unclassified', 1, 21, 'B99', ARRAY['unknown fever','unexplained','mystery illness','cluster','novel','undiagnosed']);

-- Outbreak Reports (realistic sample data)
INSERT INTO outbreak_reports (district_id, state_id, disease_id, report_date, onset_date, total_cases, new_cases, deaths, recovered, hospitalized, risk_level, risk_score, is_confirmed, is_active, source, notes) VALUES
(1, 1, 1, CURRENT_DATE, CURRENT_DATE - 10, 2340, 147, 3, 1890, 287, 'critical', 9.2, true, true, 'State Health Dept', 'ICU capacity at 87%. Emergency response initiated.'),
(2, 1, 1, CURRENT_DATE, CURRENT_DATE - 8, 1244, 89, 1, 980, 124, 'high', 7.8, true, true, 'BMC', 'Urban cluster in slums. Vector control deployed.'),
(6, 2, 6, CURRENT_DATE, CURRENT_DATE - 14, 1240, 67, 8, 880, 156, 'critical', 8.7, true, true, 'ICMR', 'Post-monsoon surge. Vaccination recommended.'),
(11, 3, 3, CURRENT_DATE, CURRENT_DATE - 3, 780, 24, 0, 420, 48, 'high', 7.1, false, true, 'State Surveillance', 'Water supply contamination suspected.'),
(23, 10, 2, CURRENT_DATE, CURRENT_DATE - 7, 620, 41, 2, 380, 74, 'high', 6.8, true, true, 'NVBDCP', 'Forest region. High Anopheles density.'),
(21, 9, 9, CURRENT_DATE, CURRENT_DATE - 2, 892, 89, 0, 340, 144, 'critical', 8.9, false, true, 'AIIMS Delhi', 'Unknown etiology. Genome sequencing initiated.'),
(14, 4, 4, CURRENT_DATE, CURRENT_DATE - 12, 420, 28, 0, 312, 56, 'moderate', 5.2, true, true, 'TN Health Dept', 'NLP signals trending on Tamil platforms.'),
(19, 6, 1, CURRENT_DATE, CURRENT_DATE - 6, 380, 32, 1, 240, 67, 'moderate', 5.8, true, true, 'Rajasthan Surveillance', 'Post-monsoon dengue season.'),
(17, 5, 1, CURRENT_DATE, CURRENT_DATE - 9, 640, 38, 2, 480, 86, 'high', 6.5, true, true, 'Gujarat IDSP', 'Surge post-flood season.'),
(12, 3, 3, CURRENT_DATE, CURRENT_DATE - 5, 540, 31, 0, 290, 62, 'moderate', 5.5, false, true, 'District Hospital', 'Related to N24P cluster.');

-- Alerts
INSERT INTO alerts (outbreak_id, state_id, disease_id, severity, title, description, risk_score, tags, auto_generated) 
SELECT 
  or2.id,
  or2.state_id,
  or2.disease_id,
  'critical'::alert_severity,
  'Dengue Surge — Maharashtra, Pune District',
  'Cases spiked 340% in Pune district within 72 hours. ICU capacity at 87%. Vector control teams deployed. Emergency response initiated.',
  9.2,
  ARRAY['DENGUE', 'VECTOR-BORNE', 'CRITICAL', 'HIGH PRIORITY'],
  true
FROM outbreak_reports or2 WHERE or2.district_id = 1 LIMIT 1;

INSERT INTO alerts (state_id, disease_id, severity, title, description, risk_score, tags, auto_generated) VALUES
(9, 9, 'critical', 'Novel Viral Cluster — Delhi NCR', 'Unexplained fever cluster in 3 districts. 89 patients hospitalized. ICMR samples collected. Genome sequencing initiated.', 8.7, ARRAY['UNKNOWN PATHOGEN', 'CRITICAL'], true),
(3, 3, 'warning', 'Cholera Cluster — West Bengal', '24 new cases in North 24 Parganas. Source linked to municipal water supply contamination. Boil-water advisory issued.', 7.1, ARRAY['CHOLERA', 'WATER-BORNE', 'WARNING'], true),
(10, 2, 'warning', 'Malaria Surge — Odisha', 'Districts of Koraput and Malkangiri reporting 3x baseline. AI model predicts escalation within 14 days.', 6.8, ARRAY['MALARIA', 'VECTOR-BORNE'], true),
(4, 4, 'info', 'Typhoid Monitoring — Tamil Nadu', '12 districts with elevated signals. NLP trending upward on Tamil-language platforms.', 5.2, ARRAY['TYPHOID', 'NLP SIGNAL'], true),
(2, 6, 'info', 'Japanese Encephalitis — Uttar Pradesh', 'Post-monsoon season alert. Historical pattern suggests heightened risk in Gorakhpur. Vaccination drive recommended.', 4.8, ARRAY['ENCEPHALITIS', 'SEASONAL'], true),
(14, 5, 'monitoring', 'Influenza Watch — Himachal Pradesh', 'ILI sentinel surveillance shows mild uptick. Within acceptable seasonal variance.', 2.9, ARRAY['INFLUENZA', 'MONITORING'], true);

-- NLP Signals
INSERT INTO nlp_signals (source, source_url, source_name, raw_text, language, keywords, state_id, district_id, disease_id, relevance_score, published_at) VALUES
('news', 'https://timesofindia.com/article/1', 'Times of India', 'Pune hospitals flooded as dengue cases triple in 7 days, health officials warn of epidemic', 'en', ARRAY['dengue','hospital','epidemic','cases'], 1, 1, 1, 0.94, NOW() - INTERVAL '3 hours'),
('social', 'https://twitter.com/status/1', 'Twitter', 'बुखार से परेशान हूं, अस्पताल में बहुत भीड़ है, डेंगू का खतरा बढ़ रहा है राजस्थान में', 'hi', ARRAY['बुखार','अस्पताल','डेंगू'], 6, 19, 1, 0.87, NOW() - INTERVAL '1 hour'),
('report', 'https://icmr.gov.in/bulletin/1', 'ICMR Weekly', 'Cluster of 34 encephalitis cases detected in Gorakhpur region. Cerebrospinal fluid samples positive for JEV.', 'en', ARRAY['encephalitis','cluster','JEV','Gorakhpur'], 2, 6, 6, 0.91, NOW() - INTERVAL '5 hours'),
('social', 'https://facebook.com/post/1', 'Facebook', 'காய்ச்சல் மருந்து கிடைக்கவில்லை, மருந்தகங்களில் பற்றாக்குறை, சென்னையில் கடும் காய்ச்சல்', 'ta', ARRAY['காய்ச்சல்','மருந்து'], 4, 14, 4, 0.78, NOW() - INTERVAL '2 hours'),
('news', 'https://ndtv.com/article/1', 'NDTV', 'WHO issues advisory on cholera risk in flood-affected Bengal districts following heavy rainfall', 'en', ARRAY['cholera','WHO','Bengal','flood'], 3, 11, 3, 0.89, NOW() - INTERVAL '4 hours'),
('who', 'https://who.int/india/bulletin', 'WHO India', 'Weekly epi-bulletin: Unusual ILI cluster detected at Indira Gandhi International Airport. 47 travelers screened.', 'en', ARRAY['ILI','cluster','airport','travelers'], 9, 21, 5, 0.96, NOW() - INTERVAL '6 hours'),
('social', 'https://twitter.com/status/2', 'Twitter', 'ਡੇਂਗੂ ਦਾ ਖਤਰਾ ਵਧ ਰਿਹਾ ਹੈ ਪੰਜਾਬ ਵਿੱਚ, ਹਸਪਤਾਲਾਂ ਵਿੱਚ ਮਰੀਜ਼ਾਂ ਦੀ ਭੀੜ', 'pa', ARRAY['ਡੇਂਗੂ','ਹਸਪਤਾਲ'], 15, NULL, 1, 0.72, NOW() - INTERVAL '30 minutes'),
('report', 'https://idsp.gov.in/weekly', 'IDSP', 'P-form data shows spike in acute diarrhoeal disease cases across 6 districts in Odisha post floods', 'en', ARRAY['diarrhoea','cholera','flood','Odisha'], 10, 23, 3, 0.83, NOW() - INTERVAL '8 hours');

-- Predictions
INSERT INTO predictions (state_id, district_id, disease_id, model_version, prediction_date, horizon_days, predicted_cases, cases_lower_ci, cases_upper_ci, risk_level, confidence, trend_pct, days_to_peak) VALUES
(1, 1, 1, '3.2', CURRENT_DATE, 14, 2750, 2400, 3100, 'critical', 0.92, 340.0, 4),
(9, 21, 9, '3.2', CURRENT_DATE, 14, 1000, 800, 1200, 'critical', 0.78, 214.0, 2),
(2, 6, 6, '3.2', CURRENT_DATE, 14, 460, 340, 580, 'high', 0.85, 88.0, 9),
(10, 23, 2, '3.2', CURRENT_DATE, 14, 750, 600, 900, 'high', 0.81, 60.0, 12),
(3, 11, 3, '3.2', CURRENT_DATE, 14, 215, 150, 280, 'moderate', 0.76, 42.0, 16),
(4, 14, 4, '3.2', CURRENT_DATE, 14, 260, 200, 320, 'moderate', 0.69, 28.0, 18),
(6, 19, 1, '3.2', CURRENT_DATE, 14, 220, 180, 260, 'moderate', 0.72, 22.0, 22),
(11, NULL, 3, '3.2', CURRENT_DATE, 30, 1200, 900, 1500, 'high', 0.74, 55.0, 25);

-- Weather data (last 7 days for key states)
INSERT INTO weather_data (state_id, recorded_date, temperature_max, temperature_min, temperature_avg, humidity, rainfall_mm, wind_speed, uv_index) VALUES
(1, CURRENT_DATE, 34.5, 26.2, 30.2, 82.0, 18.4, 12.3, 7.2),
(1, CURRENT_DATE - 1, 33.8, 25.9, 29.8, 85.0, 22.1, 10.5, 6.8),
(1, CURRENT_DATE - 2, 35.1, 27.0, 31.0, 79.0, 8.2, 14.1, 7.8),
(2, CURRENT_DATE, 36.8, 28.4, 32.6, 74.0, 4.5, 8.7, 8.1),
(3, CURRENT_DATE, 32.4, 26.8, 29.6, 88.0, 34.2, 15.6, 5.9),
(4, CURRENT_DATE, 33.2, 26.5, 29.8, 80.0, 12.8, 16.4, 7.4),
(9, CURRENT_DATE, 35.6, 27.8, 31.7, 68.0, 0.0, 9.2, 8.5),
(6, CURRENT_DATE, 37.4, 24.8, 31.1, 58.0, 2.1, 18.7, 9.1);

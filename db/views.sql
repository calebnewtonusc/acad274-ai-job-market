-- Views the JSON feeds read. Run once in phpMyAdmin (SQL tab) on ellenjun_aijobs.
-- They assume the imported table is named `aijobs_categorized` (Ellen named it that) with the same column names as
-- data/clean/aijobs_categorized.csv. The feeds in site/api read these views, and run the same math straight on the table
-- if a view doesn't exist yet.
-- Ellen's number columns are text and some have commas ("58,130"), so every SUM and AVG strips the commas and the
-- em dash wages first (X'E28094' is the em dash in utf8mb4). Without it MySQL reads "58,130" as 58. Same expression
-- as num() in site/api/_feed.php.
-- Exposure share counts High + Very high, since those are the top two of four BLS-style levels.

-- Table 1: one row per field. Proves which fields carry the most AI exposure.
-- Low/Moderate/High/VeryHigh are the exposure mix the stacked chart (2b) uses.
CREATE OR REPLACE VIEW field_summary AS
SELECT Category,
       COUNT(*) AS Jobs,
       ROUND(SUM(CAST(NULLIF(REPLACE(REPLACE(TRIM(Employment2025), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2))), 1) AS Employment2025,
       ROUND(AVG(CAST(NULLIF(REPLACE(REPLACE(TRIM(EmploymentChangePct), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2))), 1) AS AvgChangePct,
       ROUND(AVG(CAST(NULLIF(REPLACE(REPLACE(TRIM(MedianWage2025), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2)))) AS AvgMedianWage,
       ROUND(100 * SUM(AIExposure IN ('High', 'Very high')) / COUNT(*), 1) AS HighExposurePct,
       SUM(AIExposure = 'Low') AS Low,
       SUM(AIExposure = 'Moderate') AS Moderate,
       SUM(AIExposure = 'High') AS High,
       SUM(AIExposure = 'Very high') AS VeryHigh
FROM aijobs_categorized
GROUP BY Category;

-- Table 2: one row per AI exposure level. Do exposed jobs grow slower or pay more?
CREATE OR REPLACE VIEW exposure_summary AS
SELECT AIExposure,
       COUNT(*) AS Jobs,
       ROUND(SUM(CAST(NULLIF(REPLACE(REPLACE(TRIM(Employment2025), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2))), 1) AS Employment2025,
       ROUND(AVG(CAST(NULLIF(REPLACE(REPLACE(TRIM(EmploymentChangePct), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2))), 1) AS AvgChangePct,
       ROUND(AVG(CAST(NULLIF(REPLACE(REPLACE(TRIM(MedianWage2025), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2)))) AS AvgMedianWage
FROM aijobs_categorized
GROUP BY AIExposure;

-- Table 3: one row per work experience level. Are entry jobs the exposed ones?
CREATE OR REPLACE VIEW experience_summary AS
SELECT WorkExperience,
       COUNT(*) AS Jobs,
       ROUND(AVG(CAST(NULLIF(REPLACE(REPLACE(TRIM(EmploymentChangePct), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2))), 1) AS AvgChangePct,
       ROUND(AVG(CAST(NULLIF(REPLACE(REPLACE(TRIM(MedianWage2025), ',', ''), _utf8mb4 X'E28094', ''), '') AS DECIMAL(12,2)))) AS AvgMedianWage,
       ROUND(100 * SUM(AIExposure IN ('High', 'Very high')) / COUNT(*), 1) AS HighExposurePct
FROM aijobs_categorized
GROUP BY WorkExperience;

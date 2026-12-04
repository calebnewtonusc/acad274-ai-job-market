-- M3: the two datasets the site still reads from CSV, for Ellen to add to ellenjun_aijobs.
-- Steps in phpMyAdmin:
--   1. SQL tab: run the two CREATE TABLE statements below.
--   2. Select observed_ai_use, Import tab, CSV, file data/clean/observed_ai_use_by_occupation.csv,
--      "skip 1 line" on (the header row), columns enclosed by " (the default, 248 names
--      have commas in them). Expect 755 rows.
--   3. Select grad_outcomes, Import tab, CSV, file data/clean/grad_outcomes_by_major.csv,
--      skip 1 line. Expect 74 rows (73 majors plus an "Overall" row).
--   4. SQL tab: run the three CREATE VIEW statements at the bottom.
--
-- Why observed_ai_use is keyed by Occupation: aijobs_categorized has no OccupationCode
-- column, so the CSV was rebuilt to carry the occupation name. All 755 names were
-- checked against aijobs_categorized on 11/25 and every one matches.
-- Applied 2026-12-04 on ellenjun_aijobs: observed_ai_use (755 rows),
-- grad_outcomes (74 rows), and the three views below. CREATE TABLE will fail
-- if it is run again, because those tables are already there.

CREATE TABLE observed_ai_use (
  Occupation VARCHAR(255) NOT NULL,
  OccupationCode VARCHAR(10),
  ObservedExposure DECIMAL(6,4),
  PRIMARY KEY (Occupation)
);

CREATE TABLE grad_outcomes (
  Major VARCHAR(255) NOT NULL,
  Category VARCHAR(255),
  UnemploymentRate DECIMAL(6,3),
  UnderemploymentRate DECIMAL(6,3),
  MedianWageEarly INT,
  MedianWageMid INT,
  GradDegreePct DECIMAL(6,3),
  PRIMARY KEY (Major)
);

-- Observed AI use per exposure level (Table 1's last column, chart 1c).
CREATE OR REPLACE VIEW exposure_observed AS
SELECT j.AIExposure,
       COUNT(o.Occupation) AS ObservedJobs,
       ROUND(AVG(o.ObservedExposure), 3) AS AvgObservedUse
FROM aijobs_categorized j
JOIN observed_ai_use o ON o.Occupation = j.Occupation
GROUP BY j.AIExposure;

-- Observed AI use per field (Table 2's observed column, chart 2c).
CREATE OR REPLACE VIEW field_observed AS
SELECT j.Category,
       COUNT(o.Occupation) AS ObservedJobs,
       ROUND(AVG(o.ObservedExposure), 3) AS AvgObservedUse
FROM aijobs_categorized j
JOIN observed_ai_use o ON o.Occupation = j.Occupation
GROUP BY j.Category;

-- Table 3: each major with its field's share of high-exposure jobs. This is the
-- cross-reference the site is built on: grad outcomes (NY Fed) joined to AI exposure.
CREATE OR REPLACE VIEW major_summary AS
SELECT g.Major, g.Category, g.UnemploymentRate, g.UnderemploymentRate,
       g.MedianWageEarly, g.MedianWageMid,
       ROUND(100 * SUM(j.AIExposure IN ('High', 'Very high')) / NULLIF(COUNT(j.Occupation), 0), 1)
         AS CategoryHighExposurePct
FROM grad_outcomes g
LEFT JOIN aijobs_categorized j ON j.Category = g.Category
WHERE g.Major <> 'Overall'
GROUP BY g.Major, g.Category, g.UnemploymentRate, g.UnderemploymentRate,
         g.MedianWageEarly, g.MedianWageMid
ORDER BY g.UnemploymentRate DESC;

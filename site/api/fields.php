<?php
// Table 1 and the zoom panel's top level: one row per field with its totals.
// fields.php
// Reads the field_summary view in db/views.sql. Until that view exists on
// Ellen's db, it runs the same math straight on her table. Low/Moderate/High/
// VeryHigh are the exposure mix the stacked chart (2b) uses.
require __DIR__ . "/_feed.php";
$order = " ORDER BY HighExposurePct DESC";
send_rows($mysql, "SELECT Category, Jobs, Employment2025, AvgChangePct, AvgMedianWage,
       HighExposurePct, Low, Moderate, High, VeryHigh
FROM field_summary" . $order, "SELECT Category,
       COUNT(*) AS Jobs,
       ROUND(SUM(" . num("Employment2025") . "), 1) AS Employment2025,
       ROUND(AVG(" . num("EmploymentChangePct") . "), 1) AS AvgChangePct,
       ROUND(AVG(" . num("MedianWage2025") . ")) AS AvgMedianWage,
       ROUND(100 * SUM(AIExposure IN ('High', 'Very high')) / COUNT(*), 1) AS HighExposurePct,
       SUM(AIExposure = 'Low') AS Low,
       SUM(AIExposure = 'Moderate') AS Moderate,
       SUM(AIExposure = 'High') AS High,
       SUM(AIExposure = 'Very high') AS VeryHigh
FROM aijobs_categorized
GROUP BY Category" . $order);

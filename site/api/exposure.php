<?php
// Table 2: jobs grouped by AI exposure level, Low to Very high.
// exposure.php
// Reads the exposure_summary view in db/views.sql. Until that view exists on
// Ellen's db, it runs the same math straight on her table.
require __DIR__ . "/_feed.php";
$order = " ORDER BY FIELD(AIExposure, 'Low', 'Moderate', 'High', 'Very high')";
send_rows($mysql, "SELECT AIExposure, Jobs, Employment2025, AvgChangePct, AvgMedianWage
FROM exposure_summary" . $order, "SELECT AIExposure,
       COUNT(*) AS Jobs,
       ROUND(SUM(" . num("Employment2025") . "), 1) AS Employment2025,
       ROUND(AVG(" . num("EmploymentChangePct") . "), 1) AS AvgChangePct,
       ROUND(AVG(" . num("MedianWage2025") . ")) AS AvgMedianWage
FROM aijobs_categorized
GROUP BY AIExposure" . $order);

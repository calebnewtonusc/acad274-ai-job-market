<?php
// Table 3: jobs grouped by the work experience they ask for.
// experience.php
// Reads the experience_summary view in db/views.sql. Until that view exists on
// Ellen's db, it runs the same math straight on her table.
require __DIR__ . "/_feed.php";
$order = " ORDER BY FIELD(WorkExperience, 'None', 'Less than 5 years', '5 years or more')";
send_rows($mysql, "SELECT WorkExperience, Jobs, AvgChangePct, AvgMedianWage, HighExposurePct
FROM experience_summary" . $order, "SELECT WorkExperience,
       COUNT(*) AS Jobs,
       ROUND(AVG(" . num("EmploymentChangePct") . "), 1) AS AvgChangePct,
       ROUND(AVG(" . num("MedianWage2025") . ")) AS AvgMedianWage,
       ROUND(100 * SUM(AIExposure IN ('High', 'Very high')) / COUNT(*), 1) AS HighExposurePct
FROM aijobs_categorized
GROUP BY WorkExperience" . $order);

<?php
// Table 3 and charts 3a to 3c: one row per major, plus the "Overall" row the
// charts use for the all-majors reference lines.
// majors.php
// Reads the major_summary view and the grad_outcomes table from db/m3-imports.sql.
// Until Ellen runs that file this query fails, the feed answers
// {"error": "query failed"}, and data.html keeps the Milestone 2 snapshot for Table 3.
// Rates are rounded to 1 decimal so they match the M2 table (the CSV has 3).
require __DIR__ . "/_feed.php";
send_rows($mysql, "SELECT Major, Category,
       ROUND(UnemploymentRate, 1) AS UnemploymentRate,
       ROUND(UnderemploymentRate, 1) AS UnderemploymentRate,
       MedianWageEarly, MedianWageMid, CategoryHighExposurePct
FROM major_summary
UNION ALL
SELECT Major, NULL,
       ROUND(UnemploymentRate, 1), ROUND(UnderemploymentRate, 1),
       MedianWageEarly, MedianWageMid, NULL
FROM grad_outcomes
WHERE Major = 'Overall'");

<?php
// The zoom panel's inner level and the job detail bars.
// jobs.php?field=Business%20%26%20Finance   every job in one field
// jobs.php?occupation=Accountants%20and%20auditors   one job
// jobs.php                                    every job (831 rows)
require __DIR__ . "/_feed.php";

$cols = "j.Category, j.Occupation, j.Employment2025, j.Employment2035,
         j.EmploymentChange, j.EmploymentChangePct, j.MedianWage2025, j.Education,
         j.WorkExperience, j.JobTraining, j.AIExposure, o.ObservedExposure";
$from = "FROM aijobs_categorized j
LEFT JOIN observed_ai_use o ON o.Occupation = j.Occupation";

if (!empty($_GET["occupation"])) {
    $occ = $mysql->real_escape_string($_GET["occupation"]);
    send_rows($mysql, "SELECT $cols $from WHERE j.Occupation = '$occ'");
} elseif (!empty($_GET["field"])) {
    $field = $mysql->real_escape_string($_GET["field"]);
    send_rows($mysql, "SELECT $cols $from WHERE j.Category = '$field' ORDER BY CAST(NULLIF(REPLACE(REPLACE(TRIM(j.Employment2025), ',', ''), '—', ''), '') AS DECIMAL(12,2)) DESC");
} else {
    send_rows($mysql, "SELECT $cols $from ORDER BY j.Category, j.Occupation");
}

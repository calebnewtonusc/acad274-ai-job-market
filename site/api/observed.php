<?php
// Observed AI use, from the exposure_observed and field_observed views in
// db/m3-imports.sql.
// observed.php?by=exposure  one row per AI exposure level (chart 1c)
// observed.php?by=field     one row per field (chart 2c)
// Until Ellen runs that file this query fails, the feed answers
// {"error": "query failed"}, and data.html keeps the Milestone 2 snapshot for
// the observed-use columns.
require __DIR__ . "/_feed.php";

// Only these two views, so ?by= never reaches the SQL as typed.
$views = [
    "exposure" => "SELECT AIExposure, ObservedJobs, AvgObservedUse
FROM exposure_observed
ORDER BY FIELD(AIExposure, 'Low', 'Moderate', 'High', 'Very high')",
    "field" => "SELECT Category, ObservedJobs, AvgObservedUse
FROM field_observed
ORDER BY Category",
];
$by = isset($_GET["by"]) ? $_GET["by"] : "exposure";
if (!isset($views[$by])) {
    http_response_code(400);
    echo json_encode(["error" => "by must be exposure or field"]);
    exit();
}
send_rows($mysql, $views[$by]);

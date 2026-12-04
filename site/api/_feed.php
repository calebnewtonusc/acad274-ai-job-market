<?php
// Shared helper for every feed: run one SELECT, answer with a JSON array.
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=utf-8");
// A GitHub zip has no config.php (the password stays off the repo). Answer
// JSON so the pages can fall back to site/jobs.json instead of a PHP fatal.
if (!is_file(__DIR__ . "/config.php")) {
    http_response_code(500);
    echo json_encode(["error" => "db connection failed"]);
    exit();
}
require __DIR__ . "/config.php";

// iyaserver prints floats w every digit (30264.70000000000072...), so cap it
// at the shortest exact form. Seen on the live feeds 11/28.
ini_set("serialize_precision", "-1");

// Ellen's number columns are text and some have commas ("58,130"). MySQL reads
// "58,130" as 58, and the 6 jobs whose wage is an em dash count as $0 (same fix
// as Ellen's view_wage_by_ai_exposure). db/views.sql uses the same expression.
function num($col) {
    return "CAST(NULLIF(REPLACE(REPLACE(TRIM($col), ',', ''), '\u{2014}', ''), '') AS DECIMAL(12,2))";
}

// Uses query() + fetch_assoc, the same calls the tested feed.example.php uses,
// so it doesn't depend on mysqlnd being on the server.
function fetch_rows($mysql, $sql) {
    $result = $mysql->query($sql);
    if ($result === false) {
        throw new mysqli_sql_exception("query failed");
    }
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }
    return $rows;
}

// $sql reads a view from db/views.sql. $fallback is the same math run straight
// on aijobs_categorized, so the feed stays live until the views are created.
function send_rows($mysql, $sql, $fallback = null) {
    try {
        $rows = fetch_rows($mysql, $sql);
    } catch (mysqli_sql_exception $e) {
        try {
            if ($fallback === null) {
                throw $e;
            }
            $rows = fetch_rows($mysql, $fallback);
        } catch (mysqli_sql_exception $e) {
            http_response_code(500);
            echo json_encode(["error" => "query failed"]);
            exit();
        }
    }
    echo json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_NUMERIC_CHECK);
    $mysql->close();
}

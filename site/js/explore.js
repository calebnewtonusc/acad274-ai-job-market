// Field explorer: the user picks a field and decides what counts as "exposed",
// and the page re-runs the jobs.php query for that field and redraws.
// Week 13/14 pattern: $.getJSON on a feed with a ?field= filter, then a loop.
// This is the interactive viz the Final Build asks for ("letting users enter custom
// information and filtering or re-running the underlying data query").
(function () {
  "use strict";
  const FEEDS = "api/";
  const LEVELS = ["Low", "Moderate", "High", "Very high"];
  let chart = null;
  let jobs = []; // rows for the field that's loaded
  let jobSnapshot = null;

  // GitHub zip has no config.php, so jobs.php fails. jobs.json is the same
  // occupation list, shipped with the site.
  const offlineJobs = function (field) {
    const done = $.Deferred();
    const finish = function () {
      done.resolve((jobSnapshot || []).filter(function (row) {
        return row.Category === field;
      }));
    };
    if (jobSnapshot) finish();
    else {
      $.getJSON("jobs.json")
        .done(function (rows) {
          if (Array.isArray(rows)) jobSnapshot = rows;
          finish();
        })
        .fail(function () { done.reject(); });
    }
    return done.promise();
  };

  // Ellen's numbers are text and some have commas ("1,595.2"), so parse them here.
  const num = function (v) {
    const n = parseFloat(String(v).replace(/,/g, ""));
    return isNaN(n) ? null : n;
  };

  // The lowest level the user counts as exposed, from the radio buttons.
  const cutoff = function () {
    return LEVELS.indexOf($("input[name=ex-cut]:checked").val());
  };
  const isExposed = function (job) {
    return LEVELS.indexOf(job.AIExposure) >= cutoff();
  };

  const avg = function (list) {
    if (list.length === 0) {
      return null;
    }
    let total = 0;
    for (let i = 0; i < list.length; i++) {
      total += num(list[i].EmploymentChangePct);
    }
    return total / list.length;
  };
  const pct = function (n) {
    return n === null ? "n/a" : (n > 0 ? "+" : "") + n.toFixed(1) + "%";
  };

  // Loads one field's jobs from the feed, then redraws.
  const loadField = function (field) {
    $("#ex-status").text("Loading " + field + "...");
    const drawRows = function (rows) {
      if (!Array.isArray(rows) || rows.length === 0) {
        jobs = [];
        $("#ex-status").text("No jobs found for " + field + ".");
        return;
      }
      jobs = rows;
      $("#ex-status").text("");
      redraw();
    };
    $.getJSON(FEEDS + "jobs.php", { field: field })
      .done(function (rows) {
        if (Array.isArray(rows) && rows.length) drawRows(rows);
        else offlineJobs(field).done(drawRows).fail(function () {
          $("#ex-status").text("The job list could not be loaded.");
        });
      })
      .fail(function () {
        offlineJobs(field).done(drawRows).fail(function () {
          $("#ex-status").text("The job list could not be loaded.");
        });
      });
  };

  // Recomputes the headline and the chart from what's loaded and the controls.
  const redraw = function () {
    const search = $("#ex-search").val().trim().toLowerCase();
    const field = $("#ex-field").val();
    const exposed = [];
    const rest = [];
    for (let i = 0; i < jobs.length; i++) {
      if (isExposed(jobs[i])) {
        exposed.push(jobs[i]);
      } else {
        rest.push(jobs[i]);
      }
    }

    let line =
      "In " +
      field +
      ", " +
      exposed.length +
      " of " +
      jobs.length +
      " jobs count as exposed by your definition. ";
    if (exposed.length > 0 && rest.length > 0) {
      line +=
        "Exposed jobs are projected to change " +
        pct(avg(exposed)) +
        " by 2035, the rest " +
        pct(avg(rest)) +
        ".";
    } else if (exposed.length > 0) {
      line +=
        "Every job here is exposed. Average projected change: " +
        pct(avg(exposed)) +
        ".";
    } else {
      line += "None are. Average projected change: " + pct(avg(rest)) + ".";
    }
    $("#ex-headline").text(line);

    // Biggest jobs first, top 15 so the chart stays readable. A search shows matches only.
    let shown = jobs.slice().sort(function (a, b) {
      return num(b.Employment2025) - num(a.Employment2025);
    });
    if (search !== "") {
      shown = shown.filter(function (j) {
        return j.Occupation.toLowerCase().indexOf(search) !== -1;
      });
    }
    shown = shown.slice(0, 15);
    $("#ex-empty").text(
      shown.length === 0
        ? "No job in " + field + ' matches "' + search + '".'
        : "",
    );

    const css = getComputedStyle(document.documentElement);
    const hot = css.getPropertyValue("--accent").trim();
    const cool = css.getPropertyValue("--line").trim();
    const labels = [];
    const values = [];
    const colors = [];
    for (let i = 0; i < shown.length; i++) {
      labels.push(shown[i].Occupation);
      values.push(num(shown[i].EmploymentChangePct));
      colors.push(isExposed(shown[i]) ? hot : cool);
    }

    if (chart === null) {
      chart = new Chart(document.getElementById("ex-chart"), {
        type: "bar",
        data: {
          labels: labels,
          datasets: [
            {
              label: "Projected change 2025 to 2035",
              data: values,
              backgroundColor: colors,
              borderRadius: 4,
            },
          ],
        },
        options: {
          indexAxis: "y",
          maintainAspectRatio: false,
          animation: { duration: 600 },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (c) {
                  const job = shown[c.dataIndex];
                  return pct(c.parsed.x) + ", AI exposure: " + job.AIExposure;
                },
              },
            },
          },
          scales: {
            x: {
              ticks: {
                callback: function (n) {
                  return n + "%";
                },
              },
            },
            y: { ticks: { autoSkip: false, font: { size: 11 } } },
          },
        },
      });
    } else {
      // Updating in place makes Chart.js animate the bars to their new values.
      chart.data.labels = labels;
      chart.data.datasets[0].data = values;
      chart.data.datasets[0].backgroundColor = colors;
      chart.options.plugins.tooltip.callbacks.label = function (c) {
        return (
          pct(c.parsed.x) + ", AI exposure: " + shown[c.dataIndex].AIExposure
        );
      };
      chart.update();
    }
  };

  $(function () {
    if (!document.getElementById("ex-chart") || typeof Chart === "undefined") {
      return;
    }
    // Fill the dropdown from the fields feed, falling back to the M2 snapshot list.
    const fill = function (names) {
      // .text() escapes names like "Business & Finance" safely.
      const $sel = $("#ex-field").empty();
      for (let i = 0; i < names.length; i++) {
        $sel.append($("<option>").val(names[i]).text(names[i]));
      }
      // Starts on a field where the exposed setting visibly changes the answer.
      const first = "Engineering & Architecture";
      $sel.val(names.indexOf(first) !== -1 ? first : names[0]);
      loadField($("#ex-field").val());
    };
    $.getJSON(FEEDS + "fields.php")
      .done(function (rows) {
        fill(
          rows
            .map(function (r) {
              return r.Category;
            })
            .sort(),
        );
      })
      .fail(function () {
        const snap = window.M2 ? window.M2.fields : [];
        fill(
          snap
            .map(function (r) {
              return r.Category;
            })
            .sort(),
        );
      });

    $("#ex-field").on("change", function () {
      $("#ex-search").val("");
      loadField($(this).val());
    });
    $("input[name=ex-cut]").on("change", redraw);
    $("#ex-search").on("input", redraw);
  });
})();

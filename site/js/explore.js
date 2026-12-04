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
    if (v == null || v === "") return null;
    const n = parseFloat(String(v).replace(/,/g, "").replace(/—/g, ""));
    return isNaN(n) ? null : n;
  };
  // A live feed can return job names with blank change figures. Those rows
  // would draw an empty chart, so they do not count.
  const chartable = function (rows) {
    if (!Array.isArray(rows) || rows.length === 0) return false;
    let scored = 0;
    for (let i = 0; i < rows.length; i++) {
      if (num(rows[i].EmploymentChangePct) !== null) scored++;
    }
    return scored * 2 >= rows.length;
  };
  const fieldNames = function () {
    const rows = Array.isArray(window.JOBS) ? window.JOBS : [];
    const seen = {};
    const names = [];
    for (let i = 0; i < rows.length; i++) {
      const name = rows[i].Category;
      if (name && !seen[name]) {
        seen[name] = true;
        names.push(name);
      }
    }
    if (names.length) return names.sort();
    const snap = window.M2 && window.M2.fields ? window.M2.fields : [];
    return snap
      .map(function (row) { return row.Category; })
      .filter(Boolean)
      .sort();
  };
  // jobs-data.js ships with the page, so a zip with no database still has bars.
  const savedJobs = function (field) {
    const rows = window.JOBS;
    if (!Array.isArray(rows)) return [];
    return rows.filter(function (row) {
      return row.Category === field;
    });
  };
  const ensureCanvas = function () {
    const existing = document.getElementById("ex-chart");
    if (existing && document.body.contains(existing)) return existing;
    chart = null;
    const box = document.querySelector(".explorer .chart-box");
    if (!box) return null;
    box.replaceChildren();
    const el = document.createElement("canvas");
    el.id = "ex-chart";
    el.setAttribute("aria-label", "Projected change for the biggest jobs in the chosen field");
    box.appendChild(el);
    return el;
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
    if (!field) return;
    $("#ex-status").text("Loading " + field + "...");
    const drawRows = function (rows) {
      if (!chartable(rows)) return false;
      jobs = rows;
      $("#ex-status").text("");
      redraw();
      return true;
    };
    // The page already has every occupation. Draw that first so a zip with no
    // database, or a feed that comes back without change percentages, still
    // has bars. Replace it only when the database rows are actually plottable.
    if (!drawRows(savedJobs(field))) {
      offlineJobs(field).done(function (rows) {
        if (!drawRows(rows)) {
          jobs = [];
          $("#ex-status").text("No jobs found for " + field + ".");
        }
      }).fail(function () {
        if (!jobs.length) $("#ex-status").text("The job list could not be loaded.");
      });
    }
    $.getJSON(FEEDS + "jobs.php", { field: field })
      .done(function (rows) {
        drawRows(rows);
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
      const canvas = ensureCanvas();
      if (!canvas || typeof Chart === "undefined") return;
      chart = new Chart(canvas, {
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
      const box = document.querySelector(".explorer .chart-box");
      if (box && typeof Chart === "undefined") {
        box.textContent = "Chart library did not load.";
      }
      return;
    }
    // Fill the dropdown from the job list shipped with the page. fields.php
    // can replace it later, but the bars do not wait on that request.
    const fill = function (names) {
      if (!names.length) return;
      const $sel = $("#ex-field");
      const previous = $sel.val();
      // .text() escapes names like "Business & Finance" safely.
      $sel.empty();
      for (let i = 0; i < names.length; i++) {
        $sel.append($("<option>").val(names[i]).text(names[i]));
      }
      // Starts on a field where the exposed setting visibly changes the answer.
      const first = "Engineering & Architecture";
      const pick = names.indexOf(previous) !== -1
        ? previous
        : names.indexOf(first) !== -1
          ? first
          : names[0];
      $sel.val(pick);
      if (pick !== previous) loadField(pick);
    };
    fill(fieldNames());
    $.getJSON(FEEDS + "fields.php")
      .done(function (rows) {
        if (!Array.isArray(rows)) return;
        const names = rows
          .map(function (r) { return r && r.Category; })
          .filter(Boolean)
          .sort();
        fill(names);
      });

    $("#ex-field").on("change", function () {
      $("#ex-search").val("");
      loadField($(this).val());
    });
    $("input[name=ex-cut]").on("change", redraw);
    $("#ex-search").on("input", redraw);
  });
})();

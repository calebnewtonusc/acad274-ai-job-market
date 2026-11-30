// Draws the nine data-page charts.
// M3: the data comes live from our php feeds (Week 13 pattern: $.getJSON, then a
// loop). Tables 1 and 2 and their six charts read exposure.php and fields.php.
// Table 3 reads majors.php and the observed AI use columns read observed.php once
// Ellen runs db/m3-imports.sql; until then they come from window.M2 (tools/build.py).
// If a feed fails, the page falls back to the M2 snapshot so nothing breaks.
(function () {
  "use strict";
  const FEEDS = "api/"; // feeds sit next to the pages on iyaserver

  // Week 13 pattern: one ajax call per feed, wait for both.
  const start = function () {
    const snap = window.M2;
    if (typeof $ === "undefined") {
      draw(snap, "jQuery did not load");
      return;
    }
    $.when($.getJSON(FEEDS + "exposure.php"), $.getJSON(FEEDS + "fields.php"))
      .done(function (exRes, fiRes) {
        const live = merge(snap, exRes[0], fiRes[0]);
        if (live) {
          fillTables(live);
          // Observed AI use and Table 3 are extra calls. If observed.php or
          // majors.php isn't live yet (the imports haven't run), that part
          // keeps the snapshot and the rest stays live.
          const observed = $.when(
            $.getJSON(FEEDS + "observed.php?by=exposure"),
            $.getJSON(FEEDS + "observed.php?by=field")
          ).done(function (obExRes, obFiRes) {
            if (mergeObserved(live, obExRes[0], obFiRes[0])) {
              fillTables(live);
            }
          });
          const majors = $.getJSON(FEEDS + "majors.php").done(function (rows) {
            if (mergeMajors(live, rows)) {
              fillMajors(live);
            }
          });
          // Draw once both calls finish, whether they worked or not.
          $.when(settled(observed), settled(majors)).done(function () {
            draw(live, "live");
          });
        } else {
          draw(snap, "a feed sent an error");
        }
      })
      .fail(function () {
        draw(snap, "the live feeds could not be reached");
      });
  };

  // Puts the live rows on top of the snapshot. Live numbers win; the observed-use
  // columns start from the snapshot and mergeObserved swaps them in if it can.
  const merge = function (snap, exposure, fields) {
    if (!Array.isArray(exposure) || !Array.isArray(fields) || !snap) {
      return null;
    }
    const D = JSON.parse(JSON.stringify(snap));
    const oldEx = {};
    snap.exposure.forEach(function (r) {
      oldEx[r.AIExposure] = r;
    });
    const oldFi = {};
    snap.fields.forEach(function (r) {
      oldFi[r.Category] = r;
    });
    D.exposure = exposure.map(function (r) {
      const o = oldEx[r.AIExposure] || {};
      r.ObservedJobs = o.ObservedJobs;
      r.AvgObservedUse = o.AvgObservedUse;
      return r;
    });
    D.fields = fields.map(function (r) {
      const o = oldFi[r.Category] || {};
      r.ObservedJobs = o.ObservedJobs;
      r.AvgObservedUse = o.AvgObservedUse;
      r.Mix = {
        Low: r.Low,
        Moderate: r.Moderate,
        High: r.High,
        "Very high": r.VeryHigh,
      };
      return r;
    });
    return D;
  };

  // $.when stops at the first failed call, so this turns a call that might fail
  // into one that always finishes.
  const settled = function (call) {
    const done = $.Deferred();
    call.always(function () {
      done.resolve();
    });
    return done.promise();
  };

  // Puts live observed AI use (observed.php) on top of the snapshot's columns.
  // A level or field the feed doesn't send keeps its snapshot value.
  const mergeObserved = function (D, exposure, fields) {
    if (!Array.isArray(exposure) || !Array.isArray(fields) ||
        exposure.length === 0 || fields.length === 0) {
      return false;
    }
    const byLevel = {};
    exposure.forEach(function (r) {
      byLevel[r.AIExposure] = r;
    });
    const byField = {};
    fields.forEach(function (r) {
      byField[r.Category] = r;
    });
    D.exposure.forEach(function (r) {
      const o = byLevel[r.AIExposure];
      if (o) {
        r.ObservedJobs = o.ObservedJobs;
        r.AvgObservedUse = o.AvgObservedUse;
      }
    });
    D.fields.forEach(function (r) {
      const o = byField[r.Category];
      if (o) {
        r.ObservedJobs = o.ObservedJobs;
        r.AvgObservedUse = o.AvgObservedUse;
      }
    });
    D.observedLive = true;
    return true;
  };

  // Puts the live majors on top of the snapshot. The feed sends 73 majors plus
  // one "Overall" row; the charts want them apart, sorted by unemployment.
  const mergeMajors = function (D, rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return false;
    }
    let overall = null;
    const majors = [];
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].Major === "Overall") {
        overall = rows[i];
      } else {
        majors.push(rows[i]);
      }
    }
    if (!overall || majors.length === 0) {
      return false;
    }
    majors.sort(function (a, b) {
      return b.UnemploymentRate - a.UnemploymentRate;
    });
    D.majors = majors;
    D.majors_overall = overall;
    D.majorsLive = true;
    return true;
  };

  // Rebuilds the body of Table 3 from the live majors, same columns as the M2 table.
  const fillMajors = function (D) {
    const pct = function (n) {
      return n === null || n === undefined ? "" : Number(n).toFixed(1) + "%";
    };
    const dollars = function (n) {
      return "$" + Math.round(n).toLocaleString("en-US");
    };
    let rows = "";
    for (let i = 0; i < D.majors.length; i++) {
      const r = D.majors[i];
      rows += "<tr><td>" + r.Major + "</td><td>" + (r.Category || "") +
        "</td><td>" + pct(r.UnemploymentRate) + "</td><td>" +
        pct(r.UnderemploymentRate) + "</td><td>" + dollars(r.MedianWageEarly) +
        "</td><td>" + dollars(r.MedianWageMid) + "</td><td>" +
        pct(r.CategoryHighExposurePct) + "</td></tr>";
    }
    const o = D.majors_overall;
    rows += "<tr><td><strong>All majors</strong></td><td></td><td>" +
      pct(o.UnemploymentRate) + "</td><td>" + pct(o.UnderemploymentRate) +
      "</td><td>" + dollars(o.MedianWageEarly) + "</td><td>" +
      dollars(o.MedianWageMid) + "</td><td></td></tr>";
    $("#t3").nextAll(".tbl").first().find("tbody").html(rows);
  };

  // Rebuilds the bodies of Tables 1 and 2 from the live rows.
  const fillTables = function (D) {
    const thousands = function (n) {
      return Number(n).toLocaleString("en-US", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
    };
    const change = function (n) {
      return (n > 0 ? "+" : "") + Number(n).toFixed(1) + "%";
    };
    const dollars = function (n) {
      return "$" + Math.round(n).toLocaleString("en-US");
    };
    const observed = function (r) {
      if (r.AvgObservedUse === undefined || r.AvgObservedUse === null) {
        return "n/a";
      }
      return (
        Number(r.AvgObservedUse).toFixed(3) +
        ' <span class="sub">(' + r.ObservedJobs + " jobs)</span>"
      );
    };
    let rows = "";
    for (let i = 0; i < D.exposure.length; i++) {
      const r = D.exposure[i];
      rows += "<tr><td>" + r.AIExposure + "</td><td>" + r.Jobs + "</td><td>" +
        thousands(r.Employment2025) + "</td><td>" + change(r.AvgChangePct) +
        "</td><td>" + dollars(r.AvgMedianWage) + "</td><td>" + observed(r) +
        "</td></tr>";
    }
    // The tables come right after their section headings (#t1, #t2).
    $("#t1").nextAll(".tbl").first().find("tbody").html(rows);
    rows = "";
    for (let i = 0; i < D.fields.length; i++) {
      const r = D.fields[i];
      rows += "<tr><td>" + r.Category + "</td><td>" + r.Jobs + "</td><td>" +
        thousands(r.Employment2025) + "</td><td>" +
        Number(r.HighExposurePct).toFixed(1) + "%</td><td>" + observed(r) +
        "</td><td>" + change(r.AvgChangePct) + "</td><td>" +
        dollars(r.AvgMedianWage) + "</td></tr>";
    }
    $("#t2").nextAll(".tbl").first().find("tbody").html(rows);
  };

  const draw = function (D, source) {
  const status = document.getElementById("data-status");
  if (status) {
    status.textContent =
      source === "live"
        ? (D.majorsLive
            ? "Live: all three tables and nine charts just loaded from ellenjun_aijobs."
            : "Live: Tables 1 and 2 and their six charts just loaded from ellenjun_aijobs. Table 3 is the Milestone 2 snapshot until the majors data is imported.") +
          (D.observedLive
            ? ""
            : " Observed AI use is the Milestone 2 snapshot until that data is imported.")
        : "Showing the Milestone 2 snapshot: " + source + ".";
  }
  if (!D || typeof Chart === "undefined") {
    document.querySelectorAll(".chart-box").forEach(function (box) {
      box.textContent =
        "Chart could not load. Check that js/m2-data.js and Chart.js loaded.";
    });
    return;
  }

  const css = getComputedStyle(document.documentElement);
  const v = function (name) {
    return css.getPropertyValue(name).trim();
  };
  const LEVEL_COLORS = [
    v("--lvl-low"),
    v("--lvl-moderate"),
    v("--lvl-high"),
    v("--lvl-veryhigh"),
  ];
  const ACCENT = v("--accent");
  const SLATE = v("--series-2");
  const MUTED = v("--muted");
  const money = function (n) {
    return "$" + Math.round(n).toLocaleString("en-US");
  };

  Chart.defaults.font.family = '"Inter", Helvetica, Arial, sans-serif';
  Chart.defaults.color = MUTED;
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.plugins.legend.labels.boxWidth = 12;

  const make = function (id, config) {
    const el = document.getElementById(id);
    if (el) {
      new Chart(el, config);
    }
  };

  // ---------- Table 1: by exposure level ----------
  const ex = D.exposure;
  const exLabels = ex.map(function (r) {
    return r.AIExposure;
  });

  make("c1a", {
    type: "bar",
    data: {
      labels: exLabels,
      datasets: [
        {
          label: "Avg projected change (%)",
          data: ex.map(function (r) {
            return r.AvgChangePct;
          }),
          backgroundColor: LEVEL_COLORS,
          borderRadius: 6,
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (c) {
              return c.parsed.y + "% average change";
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: "% change 2025 to 2035" },
        },
      },
    },
  });

  make("c1b", {
    type: "doughnut",
    data: {
      labels: exLabels,
      datasets: [
        {
          data: ex.map(function (r) {
            return r.Employment2025;
          }),
          backgroundColor: LEVEL_COLORS,
          borderWidth: 2,
          borderColor: "#fff",
        },
      ],
    },
    options: {
      cutout: "58%",
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: function (c) {
              return (
                c.label +
                ": " +
                Math.round(c.parsed).toLocaleString("en-US") +
                "k jobs"
              );
            },
          },
        },
      },
    },
  });

  make("c1c", {
    type: "line",
    data: {
      labels: exLabels,
      datasets: [
        {
          label: "Avg observed AI use",
          data: ex.map(function (r) {
            return r.AvgObservedUse;
          }),
          borderColor: ACCENT,
          backgroundColor: ACCENT,
          tension: 0.25,
          yAxisID: "y",
        },
        {
          label: "Avg median wage",
          data: ex.map(function (r) {
            return r.AvgMedianWage;
          }),
          borderColor: SLATE,
          backgroundColor: SLATE,
          borderDash: [6, 4],
          tension: 0.25,
          yAxisID: "y1",
        },
      ],
    },
    options: {
      plugins: { legend: { position: "bottom" } },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: "observed use (0 to 1)" },
        },
        y1: {
          position: "right",
          grid: { drawOnChartArea: false },
          ticks: {
            callback: function (n) {
              return "$" + n / 1000 + "k";
            },
          },
        },
      },
    },
  });

  // ---------- Table 2: by field ----------
  const fields = D.fields;
  const fLabels = fields.map(function (r) {
    return r.Category;
  });

  make("c2a", {
    type: "bar",
    data: {
      labels: fLabels,
      datasets: [
        {
          label: "% rated High or Very high",
          data: fields.map(function (r) {
            return r.HighExposurePct;
          }),
          backgroundColor: ACCENT,
          borderRadius: 4,
        },
      ],
    },
    options: {
      indexAxis: "y",
      plugins: { legend: { display: false } },
      scales: {
        x: {
          min: 0,
          max: 100,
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

  make("c2b", {
    type: "bar",
    data: {
      labels: fLabels,
      datasets: ["Low", "Moderate", "High", "Very high"].map(function (lvl, i) {
        return {
          label: lvl,
          backgroundColor: LEVEL_COLORS[i],
          data: fields.map(function (r) {
            return Math.round((1000 * r.Mix[lvl]) / r.Jobs) / 10;
          }),
        };
      }),
    },
    options: {
      indexAxis: "y",
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: function (c) {
              return c.dataset.label + ": " + c.parsed.x + "% of occupations";
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          max: 100,
          ticks: {
            callback: function (n) {
              return n + "%";
            },
          },
        },
        y: { stacked: true, ticks: { autoSkip: false, font: { size: 11 } } },
      },
    },
  });

  const maxEmp = Math.max.apply(
    null,
    fields.map(function (r) {
      return r.Employment2025;
    }),
  );
  make("c2c", {
    type: "bubble",
    data: {
      datasets: [
        {
          label: "Fields",
          backgroundColor: "rgba(194, 65, 12, 0.35)",
          borderColor: ACCENT,
          data: fields.map(function (r) {
            return {
              x: r.HighExposurePct,
              y: r.AvgObservedUse,
              r: 4 + 22 * Math.sqrt(r.Employment2025 / maxEmp),
              name: r.Category,
              emp: r.Employment2025,
            };
          }),
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (c) {
              const p = c.raw;
              return (
                p.name +
                ": " +
                p.x +
                "% rated high, observed " +
                p.y +
                ", " +
                Math.round(p.emp).toLocaleString("en-US") +
                "k jobs"
              );
            },
          },
        },
      },
      scales: {
        x: {
          min: -5,
          max: 108,
          // Padding keeps edge bubbles whole; hide the -5 and 105 ticks it creates.
          ticks: {
            callback: function (n) {
              return n < 0 || n > 100 ? "" : n + "%";
            },
          },
          title: {
            display: true,
            text: "% of occupations rated High or Very high",
          },
        },
        y: {
          min: 0,
          title: { display: true, text: "avg observed AI use (0 to 1)" },
        },
      },
    },
  });

  // ---------- Table 3: by major ----------
  const majors = D.majors;
  const overall = D.majors_overall;
  const top15 = majors.slice(0, 15);

  make("c3a", {
    type: "bar",
    data: {
      labels: top15
        .map(function (r) {
          return r.Major;
        })
        .concat(["All majors"]),
      datasets: [
        {
          label: "Unemployment (%)",
          data: top15
            .map(function (r) {
              return r.UnemploymentRate;
            })
            .concat([overall.UnemploymentRate]),
          backgroundColor: top15
            .map(function () {
              return ACCENT;
            })
            .concat([SLATE]),
          borderRadius: 4,
        },
      ],
    },
    options: {
      indexAxis: "y",
      plugins: { legend: { display: false } },
      scales: {
        x: {
          beginAtZero: true,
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

  const refLines = {
    id: "refLines",
    afterDraw: function (chart) {
      const ctx = chart.ctx,
        xs = chart.scales.x,
        ys = chart.scales.y;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = SLATE;
      const x = xs.getPixelForValue(overall.UnderemploymentRate);
      const y = ys.getPixelForValue(overall.UnemploymentRate);
      ctx.beginPath();
      ctx.moveTo(x, ys.top);
      ctx.lineTo(x, ys.bottom);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xs.left, y);
      ctx.lineTo(xs.right, y);
      ctx.stroke();
      ctx.restore();
    },
  };
  make("c3b", {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Majors",
          backgroundColor: "rgba(194, 65, 12, 0.6)",
          pointRadius: 4,
          data: majors.map(function (r) {
            return {
              x: r.UnderemploymentRate,
              y: r.UnemploymentRate,
              name: r.Major,
            };
          }),
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (c) {
              return (
                c.raw.name +
                ": " +
                c.raw.y +
                "% unemployed, " +
                c.raw.x +
                "% underemployed"
              );
            },
          },
        },
      },
      scales: {
        x: { title: { display: true, text: "underemployment (%)" } },
        y: {
          beginAtZero: true,
          title: { display: true, text: "unemployment (%)" },
        },
      },
    },
    plugins: [refLines],
  });

  const byEarly = majors
    .slice()
    .sort(function (a, b) {
      return (
        b.MedianWageEarly - a.MedianWageEarly ||
        b.MedianWageMid - a.MedianWageMid
      );
    })
    .slice(0, 12);
  make("c3c", {
    type: "bar",
    data: {
      labels: byEarly.map(function (r) {
        return r.Major;
      }),
      datasets: [
        {
          label: "Early career",
          data: byEarly.map(function (r) {
            return r.MedianWageEarly;
          }),
          backgroundColor: ACCENT,
          borderRadius: 4,
        },
        {
          label: "Mid career",
          data: byEarly.map(function (r) {
            return r.MedianWageMid;
          }),
          backgroundColor: SLATE,
          borderRadius: 4,
        },
      ],
    },
    options: {
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: function (c) {
              return c.dataset.label + ": " + money(c.parsed.y);
            },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            autoSkip: false,
            maxRotation: 60,
            minRotation: 45,
            font: { size: 10 },
          },
        },
        y: {
          beginAtZero: true,
          ticks: {
            callback: function (n) {
              return "$" + n / 1000 + "k";
            },
          },
        },
      },
    },
  });
  };

  if (typeof $ !== "undefined") {
    $(start);
  } else {
    start();
  }
})();

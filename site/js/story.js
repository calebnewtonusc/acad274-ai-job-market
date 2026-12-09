// The interactive narrative: a timed, scripted walkthrough of our argument in
// seven frames (about 80 seconds), built from Mikayla's storyboard and Caleb's
// recording script. Course patterns: jQuery animate(), fadeIn, delay and a
// chained setTimeout timeline (Weeks 8 and 15), Chart.js update() for the bars.
//
// Every number comes from the same php feeds as the Data page. If a feed can't
// be reached, the frame uses the saved numbers in FALLBACK, which are the same
// query results (exposure_summary, exposure_observed, field_summary,
// field_observed, major_summary on ellenjun_aijobs) copied on 12/8.
//
// Narration: Mikayla's recordings, site/audio/frame1.m4a to frame7.m4a; each
// frame plays its own, and each frame's dur is at least its recording's length. Until then the caption under the stage carries the script.
$(function () {
  if (!$("#story").length) return;

  const FALLBACK = {
    levels: ["Low", "Moderate", "High", "Very high"],
    counts: [213, 206, 206, 206],
    observed: [0.001, 0.008, 0.06, 0.241],
    observedJobs: [201, 184, 180, 190],
    fields: [],
    grads: {
      "Computer Engineering": 7.8,
      "Computer Science": 7.0,
      "All majors": 4.2,
    },
    healthcare: { Jobs: 89, High: 29, VeryHigh: 4, Moderate: 32, Low: 24 },
  };
  const D = JSON.parse(JSON.stringify(FALLBACK));

  // ---------- data ----------
  const load = function () {
    const ex = $.getJSON("api/exposure.php").done(function (rows) {
      D.levels.forEach(function (level, i) {
        rows.forEach(function (r) {
          if (r.AIExposure === level) D.counts[i] = +r.Jobs;
        });
      });
    });
    const ob = $.getJSON("api/observed.php?by=exposure").done(function (rows) {
      D.levels.forEach(function (level, i) {
        rows.forEach(function (r) {
          if (r.AIExposure === level) {
            D.observed[i] = +r.AvgObservedUse;
            D.observedJobs[i] = +r.ObservedJobs;
          }
        });
      });
    });
    const fi = $.when(
      $.getJSON("api/fields.php"),
      $.getJSON("api/observed.php?by=field"),
    ).done(function (fRes, oRes) {
      const use = {};
      oRes[0].forEach(function (r) {
        use[r.Category] = +r.AvgObservedUse;
      });
      D.fields = fRes[0]
        .map(function (r) {
          if (r.Category === "Healthcare") D.healthcare = r;
          return {
            name: r.Category,
            high: +r.HighExposurePct,
            use: use[r.Category],
          };
        })
        .sort(function (a, b) {
          return b.high - a.high;
        });
    });
    const ma = $.getJSON("api/majors.php").done(function (rows) {
      rows.forEach(function (r) {
        if (
          r.Major === "Computer Engineering" ||
          r.Major === "Computer Science"
        ) {
          D.grads[r.Major] = +r.UnemploymentRate;
        }
        if (r.Major === "Overall") D.grads["All majors"] = +r.UnemploymentRate;
      });
    });
    // Go once every call has finished, worked or not.
    const settle = function (p) {
      const d = $.Deferred();
      p.always(function () {
        d.resolve();
      });
      return d.promise();
    };
    return $.when(settle(ex), settle(ob), settle(fi), settle(ma));
  };

  // ---------- helpers ----------
  const css = function (name) {
    return getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim();
  };
  const LEVEL_COLORS = [
    "--lvl-low",
    "--lvl-moderate",
    "--lvl-high",
    "--lvl-veryhigh",
  ].map(css);
  const $stage = $("#story-stage");
  const $caption = $("#story-caption");
  let timers = [];
  let current = 0;
  let playing = false;
  let chart = null;
  let audio = null;

  const later = function (ms, fn) {
    timers.push(setTimeout(fn, ms));
  };
  const clearTimers = function () {
    timers.forEach(clearTimeout);
    timers = [];
    $stage.find("*").stop(true, true);
  };
  // A pop-up line that slides into the stage and stays for the frame.
  const pop = function (text, cls) {
    $("<p class='story-pop'></p>")
      .addClass(cls || "")
      .text(text)
      .appendTo($stage.find(".story-pops"))
      .css({ opacity: 0, left: -24 })
      .animate({ opacity: 1, left: 0 }, 400);
  };
  const fresh = function (html) {
    if (chart) {
      chart.destroy();
      chart = null;
    }
    $stage.html(html).hide().fadeIn(300);
  };
  const levelChart = function (values, label, max) {
    chart = new Chart(document.getElementById("story-chart"), {
      type: "bar",
      data: {
        labels: D.levels,
        datasets: [
          {
            label: label,
            data: values,
            backgroundColor: LEVEL_COLORS,
            borderColor: "#562111",
            borderWidth: 0,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 1200 },
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, max: max } },
      },
    });
  };

  // ---------- the seven frames ----------
  // dur is in ms. caption is Caleb's recording script for that frame.
  const FRAMES = [
    {
      title: "Title",
      dur: 7000,
      caption:
        "AI was predicted to change some jobs more than others. But is it actually being used on them?",
      enter: function () {
        fresh(
          "<div class='story-title'>" +
            "<img src='images/crisp-logo.png' alt='Crisp' class='story-logo'>" +
            "<p class='story-q'>AI was predicted to change some jobs more than others. Is it actually being used on them?</p>" +
            "</div>",
        );
        $stage
          .find(".story-q")
          .css({ opacity: 0, fontSize: "24px" })
          .animate(
            { opacity: 1, fontSize: $(window).width() < 760 ? "30px" : "40px" },
            800,
          );
      },
    },
    {
      title: "The prediction",
      dur: 16000,
      caption:
        "Here's the prediction. A government-style rating sorts 831 US occupations into four levels of AI exposure, from low to very high. But it's a prediction. It tells us which jobs AI could do, not which ones it's actually doing.",
      enter: function () {
        fresh(
          "<div class='story-chart-box'><canvas id='story-chart' aria-label='Occupations at each AI exposure level'></canvas></div><div class='story-pops'></div>",
        );
        levelChart(D.counts, "Occupations", 250);
        later(3000, function () {
          pop(
            "A government-style rating sorts 831 US occupations into four AI exposure levels.",
          );
        });
        later(7000, function () {
          pop(
            "It's a prediction. It says which jobs AI could do, not which ones it's doing.",
          );
        });
      },
    },
    {
      title: "The reality",
      dur: 17000,
      caption:
        "Now look at the same four levels by how much people actually use AI on those jobs' tasks. Very high exposure jobs score 0.241. One step down, at high, it's 0.060. Real use drops about fourfold.",
      enter: function () {
        fresh(
          "<div class='story-chart-box'><canvas id='story-chart' aria-label='Average observed AI use at each exposure level'></canvas></div><div class='story-pops'></div>",
        );
        // Start from the counts so the bars visibly morph into real use.
        levelChart(
          D.counts.map(function (n) {
            return n / 1000;
          }),
          "Avg observed AI use (0 to 1)",
          0.3,
        );
        later(600, function () {
          chart.data.datasets[0].data = D.observed.slice();
          chart.options.animation.duration = 1000;
          chart.update();
        });
        later(2000, function () {
          pop(
            "Now the same four levels by how much people actually use AI on those jobs' tasks.",
          );
        });
        // Pulse the High and Very high bars three times.
        [6000, 6500, 7000, 7500, 8000, 8500].forEach(function (ms, i) {
          later(ms, function () {
            chart.data.datasets[0].borderWidth = [
              0,
              0,
              i % 2 ? 0 : 4,
              i % 2 ? 0 : 4,
            ];
            chart.update("none");
          });
        });
        later(7000, function () {
          pop(
            D.observed[3].toFixed(3) +
              " vs " +
              D.observed[2].toFixed(3) +
              ". One step down from Very high, real use drops about fourfold.",
            "story-callout",
          );
        });
      },
    },
    {
      title: "The split by field",
      dur: 16000,
      caption:
        "The split gets bigger by field. Engineering and Architecture and Tech are both almost entirely high exposure. But real AI use on Tech work is nearly ten times higher, 0.369 against 0.038.",
      enter: function () {
        fresh(
          "<div class='story-fields'><div class='story-field-head'><span>Field</span><span>Rated High or Very high</span><span>Real AI use</span></div></div>" +
            "<button type='button' class='story-small' id='story-all-fields' hidden>Show all fields</button>" +
            "<div class='story-pops'></div>",
        );
        const rows = D.fields.length
          ? D.fields
          : [
              { name: "Tech", high: 100, use: 0.369 },
              { name: "Engineering & Architecture", high: 97.2, use: 0.038 },
            ];
        const maxUse =
          Math.max.apply(
            null,
            rows.map(function (r) {
              return r.use || 0;
            }),
          ) || 1;
        rows.forEach(function (r, i) {
          later(i * 60, function () {
            const key =
              r.name === "Tech" || r.name === "Engineering & Architecture";
            $("<div class='story-field'></div>")
              .toggleClass("is-key", key)
              .append($("<span></span>").text(r.name))
              .append($("<span></span>").text(r.high.toFixed(1) + "%"))
              .append(
                $("<span class='story-use'></span>")
                  .append(
                    $("<i></i>").css(
                      "width",
                      Math.round((100 * (r.use || 0)) / maxUse) + "%",
                    ),
                  )
                  .append(
                    $("<b></b>").text(r.use == null ? "n/a" : r.use.toFixed(3)),
                  ),
              )
              .css({ opacity: 0, top: -10 })
              .appendTo($stage.find(".story-fields"))
              .animate({ opacity: 1, top: 0 }, 250);
          });
        });
        later(2000, function () {
          pop(
            "Engineering & Architecture and Tech are both almost entirely high exposure (97.2% and 100%).",
          );
          $stage
            .find(".story-field:not(.is-key)")
            .animate({ opacity: 0.3 }, 600);
          $stage.find(".story-field.is-key").addClass("is-big");
          $("#story-all-fields").prop("hidden", false);
        });
        later(8000, function () {
          pop(
            "But real AI use on Tech work is nearly 10 times higher: 0.369 against 0.038.",
            "story-callout",
          );
        });
      },
    },
    {
      title: "Recent grads",
      dur: 16000,
      caption:
        "Recent grads show a gap too. Computer Engineering and Computer Science grads are out of work at 7.8 and 7.0 percent, against 4.2 percent for all majors. That doesn't prove AI caused it, but the rest of our site lets you test that question.",
      enter: function () {
        const names = [
          "Computer Engineering",
          "Computer Science",
          "All majors",
        ];
        const max = 10;
        let html = "<div class='story-grads'>";
        names.forEach(function (n) {
          html +=
            "<div class='story-grad" +
            (n === "All majors" ? " is-all" : "") +
            "'><span>" +
            n +
            "</span>" +
            "<span class='story-grad-bar'><i></i><b>" +
            D.grads[n].toFixed(1) +
            "%</b></span></div>";
        });
        html +=
          "<div class='story-avg' style='left: calc(" +
          (100 * D.grads["All majors"]) / max +
          "% * 0.62 + 38%)'></div></div>" +
          "<p class='story-fine'>Ages 22 to 27, NY Fed. This doesn't prove AI caused it. It's the question the rest of the site lets you test.</p>" +
          "<div class='story-pops'></div>";
        fresh(html);
        names.forEach(function (n, i) {
          later(400 + i * 500, function () {
            $stage
              .find(".story-grad")
              .eq(i)
              .find("i")
              .animate({ width: (100 * D.grads[n]) / max + "%" }, 700);
          });
        });
        later(2200, function () {
          $stage.find(".story-avg").animate({ height: "100%" }, 600);
          pop(
            "Recent grads in the two most exposed tech majors are out of work more often: " +
              D.grads["Computer Engineering"].toFixed(1) +
              "% and " +
              D.grads["Computer Science"].toFixed(1) +
              "% against " +
              D.grads["All majors"].toFixed(1) +
              "% for all majors.",
          );
        });
      },
    },
    {
      title: "Your turn",
      dur: 15000,
      caption:
        "Now it's your turn: pick your field, change what counts as exposed, and search for a job you want.",
      enter: function () {
        const h = D.healthcare;
        fresh(
          "<div class='story-demo'>" +
            "<div class='story-demo-controls'>" +
            "<label>Field <select tabindex='-1'><option>Pick a field</option><option>Healthcare</option></select></label>" +
            "<span class='story-radio' data-cut='high'>High and up</span>" +
            "<span class='story-radio' data-cut='veryhigh'>Very high only</span>" +
            "<label>Find a job <input type='text' tabindex='-1' readonly></label>" +
            "</div>" +
            "<p class='story-demo-head'>Pick a field to see how much of it is rated exposed.</p>" +
            "<div class='story-demo-bar'><i></i></div>" +
            "<span class='story-cursor' aria-hidden='true'></span>" +
            "</div>" +
            "<a class='story-try ui-press' href='data.html#explore'>Try it yourself</a>" +
            "<div class='story-pops'></div>",
        );
        const $cur = $stage.find(".story-cursor");
        const move = function ($to, ms) {
          const o = $to.position();
          $cur.animate(
            {
              left: o.left + $to.outerWidth() - 8,
              top: o.top + $to.outerHeight() - 8,
            },
            ms,
          );
        };
        const setCut = function (cut) {
          const n = cut === "veryhigh" ? +h.VeryHigh : +h.High + +h.VeryHigh;
          const pct = (100 * n) / +h.Jobs;
          $stage
            .find(".story-radio")
            .removeClass("is-on")
            .filter("[data-cut='" + cut + "']")
            .addClass("is-on");
          $stage
            .find(".story-demo-head")
            .text(
              "In Healthcare, " +
                n +
                " of " +
                h.Jobs +
                " jobs (" +
                pct.toFixed(1) +
                "%) count as exposed.",
            );
          $stage.find(".story-demo-bar i").animate({ width: pct + "%" }, 700);
        };
        later(1000, function () {
          pop("Pick your field.");
          move($stage.find("select"), 700);
        });
        later(2000, function () {
          $stage.find("select").val("Healthcare");
          setCut("high");
        });
        later(5000, function () {
          pop("Change what counts as exposed.");
          move($stage.find("[data-cut='veryhigh']"), 700);
        });
        later(6000, function () {
          setCut("veryhigh");
        });
        later(9000, function () {
          pop("Search a job you want.");
          move($stage.find("input"), 700);
        });
        "nurse".split("").forEach(function (ch, i) {
          later(10000 + i * 120, function () {
            const $in = $stage.find("input");
            $in.val($in.val() + ch);
          });
        });
      },
    },
    {
      title: "End",
      dur: 10000,
      caption:
        "The exposure rating predicts which jobs AI could do, but real use doesn't line up with it. Explore the data to see where your field lands.",
      enter: function () {
        fresh(
          "<div class='story-end'>" +
            "<div class='story-card'><b>1</b>The rating and real use split above High: " +
            D.observed[3].toFixed(3) +
            " vs " +
            D.observed[2].toFixed(3) +
            ".</div>" +
            "<div class='story-card'><b>2</b>Fields rated equally exposed see very different real use: Tech 0.369, Engineering & Architecture 0.038.</div>" +
            "<div class='story-card'><b>3</b>Recent Computer Science and Computer Engineering grads are out of work more than average: " +
            D.grads["Computer Science"].toFixed(1) +
            "% and " +
            D.grads["Computer Engineering"].toFixed(1) +
            "% vs " +
            D.grads["All majors"].toFixed(1) +
            "%.</div>" +
            "</div>" +
            "<div class='story-end-actions'><button type='button' class='story-small' id='story-replay'>Replay</button>" +
            "<a class='story-try ui-press' href='data.html'>Explore the data</a></div>",
        );
        $stage.find(".story-card").each(function (i) {
          $(this)
            .css({ opacity: 0, top: 30 })
            .delay(i * 300)
            .animate({ opacity: 1, top: 0 }, 400);
        });
      },
    },
  ];

  // ---------- the timeline ----------
  const $dots = $("#story-dots");
  FRAMES.forEach(function (f, i) {
    $("<button type='button' class='story-dot'></button>")
      .attr("aria-label", "Frame " + (i + 1) + ": " + f.title)
      .data("i", i)
      .appendTo($dots);
  });

  const playAudio = function (i) {
    if (audio) audio.pause();
    audio = new Audio("audio/frame" + (i + 1) + ".m4a");
    // No file yet, or the browser blocks sound until a click: the caption still
    // carries the script, so say why in the console and keep the timeline going.
    audio.play().catch(function (err) {
      console.info(
        "Narration for frame " + (i + 1) + " is not playing: " + err.name,
      );
    });
  };

  const show = function (i) {
    clearTimers();
    current = Math.max(0, Math.min(i, FRAMES.length - 1));
    const f = FRAMES[current];
    f.enter();
    $caption.text(f.caption);
    $("#story-count").text(
      "Frame " + (current + 1) + " of " + FRAMES.length + ": " + f.title,
    );
    $dots.find(".story-dot").removeClass("is-on").eq(current).addClass("is-on");
    $("#story-back").prop("disabled", current === 0);
    $("#story-next").prop("disabled", current === FRAMES.length - 1);
    const $bar = $("#story-progress i").stop(true).css({ width: 0 });
    if (playing) {
      playAudio(current);
      $bar.animate({ width: "100%" }, f.dur, "linear");
      if (current < FRAMES.length - 1) {
        later(f.dur, function () {
          show(current + 1);
        });
      } else {
        later(f.dur, function () {
          setPlaying(false);
        });
      }
    } else if (audio) {
      audio.pause();
    }
  };

  const setPlaying = function (on) {
    playing = on;
    $("#story-pause")
      .text(on ? "Pause" : "Play")
      .attr("aria-pressed", String(!on));
    $("#story").toggleClass("is-playing", on);
  };

  // Start, Back, Pause/Play, Next, the frame dots and Replay.
  $("#story-start").on("click", function () {
    $(this).closest(".story-start").fadeOut(200);
    setPlaying(true);
    show(0);
  });
  $("#story-back").on("click", function () {
    show(current - 1);
  });
  $("#story-next").on("click", function () {
    show(current + 1);
  });
  $("#story-pause").on("click", function () {
    setPlaying(!playing);
    show(current); // resuming replays the current frame from its start
  });
  $dots.on("click", ".story-dot", function () {
    show($(this).data("i"));
  });
  $stage.on("click", "#story-replay", function () {
    setPlaying(true);
    show(0);
  });
  $stage.on("click", "#story-all-fields", function () {
    $stage.find(".story-field").stop(true).animate({ opacity: 1 }, 300);
    $(this).prop("hidden", true);
  });
  $(document).on("keydown", function (e) {
    if (
      !$("#story").is(":visible") ||
      $(e.target).is("input, select, textarea")
    )
      return;
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });

  // Frame 1 shows while the data loads. Start, or the storyboard's 5 second
  // wait, begins the sequence.
  show(0);
  load().always(function () {
    $("#story-start").prop("disabled", false).text("Start");
    later(5000, function () {
      if (!playing) $("#story-start").trigger("click");
    });
  });
});

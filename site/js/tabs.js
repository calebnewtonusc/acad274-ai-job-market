// Data page tabs: one finding at a time instead of one long scroll
// (Dent, 12/8 office hours: sub-navs or separate pages, strongest first).
// Each .section-head with an id starts a panel that runs until the next one.
// The sub-nav links become the tabs, and the URL hash picks the tab, so a link
// like data.html#t3 from the home page opens Finding 3. Without JavaScript the
// page is still the full scroll, so nothing is ever hidden for good.
$(function () {
  const $nav = $(".subnav");
  if (!$nav.length) return;

  const ids = [];
  $nav.find("a").each(function () {
    ids.push($(this).attr("href").slice(1));
  });

  // Wrap each section head and everything up to the next one in a panel.
  ids.forEach(function (id) {
    const $head = $("#" + id + ".section-head");
    if (!$head.length) return;
    $head
      .nextUntil(".section-head")
      .addBack()
      .wrapAll(
        "<div class='tab-panel' id='panel-" + id + "' role='tabpanel'></div>",
      );
  });

  // A "Next" link at the bottom of every panel but the last, so a reader can
  // go through the findings in order without scrolling back up.
  ids.forEach(function (id, i) {
    if (i === ids.length - 1) return;
    const nextId = ids[i + 1];
    const label = $nav.find("a[href='#" + nextId + "']").text();
    $("#panel-" + id).append(
      $("<p class='tab-next'></p>").append(
        $("<a class='ui-press'></a>")
          .attr("href", "#" + nextId)
          .text("Next: " + label.replace(/^(\d|Try it)/, "$1 ")),
      ),
    );
  });

  const show = function (id, scroll) {
    if (ids.indexOf(id) === -1) id = ids[0];
    $(".tab-panel").prop("hidden", true);
    // Chart.js sizes a canvas when it's drawn; a chart drawn inside a hidden
    // panel needs a resize once its panel shows.
    const resizeCharts = function () {
      if (window.Chart && Chart.instances) {
        Object.values(Chart.instances).forEach(function (chart) {
          chart.resize();
        });
      }
    };
    $("#panel-" + id)
      .prop("hidden", false)
      .hide()
      .fadeIn(200, resizeCharts);
    resizeCharts();
    $nav.find("a").removeClass("is-here").removeAttr("aria-current");
    $nav
      .find("a[href='#" + id + "']")
      .addClass("is-here")
      .attr("aria-current", "page");
    if (scroll) {
      // The sub-nav is sticky, so its own offset is wherever it's stuck right
      // now, and Next landed the reader at the bottom of the new tab. Scroll
      // to the status line under the tabs instead, which never moves.
      const $anchor = $("#data-status").length ? $("#data-status") : $nav;
      window.scrollTo({
        top: $anchor.offset().top - $nav.outerHeight() - 16,
        behavior: "smooth",
      });
    }
  };

  // Any in-page link to a tab (sub-nav, Next, citation notes) switches tabs.
  $(document).on("click", "a[href^='#']", function (event) {
    const id = $(this).attr("href").slice(1);
    if (ids.indexOf(id) === -1) return;
    event.preventDefault();
    history.replaceState(null, "", "#" + id);
    show(id, true);
  });

  $(window).on("hashchange", function () {
    show(location.hash.slice(1), true);
  });

  show(location.hash.slice(1), false);

  // Opening a link like data.html#t3 makes the browser jump to where Finding 3
  // sat before the tabs hid the rest, so the reader landed halfway down it.
  // Go to the top of the tab now, and again once everything has loaded.
  if (ids.indexOf(location.hash.slice(1)) !== -1) {
    const toTop = function () {
      const $anchor = $("#data-status").length ? $("#data-status") : $nav;
      window.scrollTo(0, $anchor.offset().top - $nav.outerHeight() - 16);
    };
    toTop();
    $(window).one("load", function () {
      setTimeout(toTop, 0);
    });
  }
});

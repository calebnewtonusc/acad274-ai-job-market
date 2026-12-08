// Clickable citations (Final Build rubric: "a clickable notation, with the
// citation hidden then revealed if someone clicks on it").
// In the page: <button type="button" class="cite" data-cite="anthropic"></button>
// This file numbers the buttons in page order, and a click shows or hides the
// source right after the button. Every source here is also on resources.html.
$(function () {
  const SOURCES = {
    exposure: {
      text: "US Bureau of Labor Statistics, AI exposure categories. The Low, Moderate, High and Very high rating for each of our 831 occupations.",
      url: "https://www.bls.gov/emp/publications/ai-exposure-categories.htm",
    },
    projections: {
      text: "BLS Employment Projections 2025 to 2035, Table 1.2, employment by detailed occupation. Employment, projected change and median wage.",
      url: "https://www.bls.gov/emp/tables/emp-by-detailed-occupation.htm",
    },
    anthropic: {
      text: "Anthropic Economic Index, labor_market_impacts/job_exposure.csv (CC-BY). Observed AI use from 0 to 1, matched to our occupations.",
      url: "https://huggingface.co/datasets/Anthropic/EconomicIndex",
    },
    nyfed: {
      text: "Federal Reserve Bank of New York, The Labor Market for Recent College Graduates. Unemployment, underemployment and wages for 73 majors, ages 22 to 27.",
      url: "https://www.newyorkfed.org/research/college-labor-market",
    },
    gallup: {
      text: "Gallup and Lumina Foundation, College Students Weigh AI's Impact on Majors and Careers. 3,801 students surveyed in October 2025.",
      url: "https://news.gallup.com/poll/704087/college-students-weigh-impact-majors-careers.aspx",
    },
    q1: {
      text: "Our query: the exposure_summary and exposure_observed views on the ellenjun_aijobs database, read by exposure.php and observed.php.",
      url: "#method",
    },
    q2: {
      text: "Our query: the field_summary and field_observed views on ellenjun_aijobs, read by fields.php and observed.php.",
      url: "#method",
    },
    q3: {
      text: "Our query: the major_summary view, which joins the NY Fed majors to our job fields, read by majors.php.",
      url: "#method",
    },
  };

  // One number per source, in the order a reader meets them.
  const numbers = {};
  let next = 1;
  $(".cite").each(function () {
    const key = $(this).data("cite");
    const source = SOURCES[key];
    if (!source) return;
    if (!numbers[key]) numbers[key] = next++;
    const n = numbers[key];
    const note = $("<span class='cite-note' role='note' hidden></span>");
    note.append(document.createTextNode(n + ". " + source.text + " "));
    const link = $("<a></a>")
      .attr("href", source.url)
      .text(
        source.url.charAt(0) === "#" ? "How we built this" : "Open the source",
      );
    if (source.url.charAt(0) !== "#") link.attr("target", "_blank");
    note.append(link);
    $(this)
      .text(n)
      .attr({ "aria-expanded": "false", "aria-label": "Source " + n })
      .after(note);
  });

  $(".cite").on("click", function () {
    const note = $(this).next(".cite-note");
    const open = note.prop("hidden");
    note.prop("hidden", !open);
    $(this).attr("aria-expanded", String(open));
    if (open) note.hide().fadeIn(200);
  });
});

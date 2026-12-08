# Final Build summary doc (DRAFT)

The Brightspace Final Build submission links to this doc. Its sections follow the
prompt's "Elements of summary document" list in order. Anything marked [NEED] is
still open. Drafted 11/25 by Caleb, so every section is the group's to edit.

## 1. Link to final site

- Site: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/ (Caleb's iyaserver space, uploaded 11/28)
- GitHub repo: https://github.com/calebnewtonusc/acad274-ai-job-market
- JSON feeds (php, live from the database):
  - https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/api/exposure.php: one row per AI exposure level
  - https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/api/fields.php: one row per job field, with its exposure mix
  - https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/api/experience.php: one row per work experience level
  - https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/api/jobs.php?field=Tech: every job in one field (also ?occupation=)

## 2. User testing implementation notes

From `docs/user-testing.md`, where each M3 tester's words and the action items live.

| Action item                  | From | What we changed in the final | Page |
| ---------------------------- | ---- | ---------------------------- | ---- |
| [NEED: after Fri 12/4 tests] |      |                              |      |

## 3. Core site premise and assertions

Premise: [NEED: group sign-off. Current home page version: "Which jobs AI was
predicted to touch, and which ones it actually is."]

Three core assertions, strongest first. The data page now leads with these as
Finding 1, 2 and 3, with a sub-nav at the top so each one is a click away instead of
one long scroll (Dent, 12/8 office hours):

1. Real AI use only jumps at the very top of the exposure rating. Occupations rated
   Very high average 0.241 observed use, against 0.060 one step down at High.
   Source: Anthropic Economic Index joined to Ellen's 831 occupations.
   URL: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#t1
2. Fields with the same rating see very different real use. Engineering & Architecture
   (97.2% rated High or Very high) averages 0.038 observed use; Tech (100%) averages
   0.369. URL: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#t2
3. Recent grads in the most exposed tech majors are out of work more often: Computer
   Engineering 7.8% and Computer Science 7.0% unemployment against 4.2% for all majors
   (NY Fed). URL: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#t3

Supporting fact for 1: no exposure level is projected to shrink on average 2025 to 2035
(Low +0.2%, Moderate +2.8%, High +3.4%, Very high +2.0%), so exposure is not loss.

[NEED: group sign-off on this order]

## 4. Narrative explanation and link

The narrative and the interactive visualizations are two different things on this site.
The narrative is the one scripted sequence that leads a first-time visitor through our
argument in a fixed order. The interactive visualizations (section 5) are tools the
user drives to test the argument on their own field.

The narrative: a timed walkthrough at the top of the Narrative page, seven frames, about
80 seconds, built from Mikayla's storyboards with Caleb's recording script as the caption
under every frame. It starts on its own after 5 seconds (or on Start); Back, Pause, Next,
the seven frame dots and the arrow keys move through it. Each frame plays its narration
from `site/audio/frame1.mp3` to `frame7.mp3` once Mikayla's recordings are in. Built with
jQuery `animate()`, `fadeIn`, `delay` and a chained `setTimeout` timeline, and Chart.js
`update()` for the bar morph, all reading the same php feeds as the Data page.
[NEED: Jerry, if you ship your own version instead, update this section]

1. Title card (0:00 to 0:05): the question fades in. Start begins the sequence.
2. The prediction (0:05 to 0:17): bars grow for the four exposure levels.
3. The reality (0:17 to 0:31): the same bars morph to observed AI use; 0.241 vs 0.060
   is called out.
4. The split by field (0:31 to 0:47): Tech and Engineering & Architecture highlighted,
   0.369 vs 0.038.
5. Recent grads (0:47 to 0:59): Computer Engineering, Computer Science and all-majors
   unemployment bars grow one at a time.
6. Your turn (0:59 to 1:14): a demo cursor picks a field and a cutoff in the explorer.
7. End card (1:14 to 1:20): the three findings, with Replay and Explore the data.

URL: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/narrative.html
[NEED: Jerry, confirm the frame timings and controls match what you built]

## 5. Interactive visualization summary and link

Field explorer, on the data page: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#explore

- The user picks one of 21 fields from a dropdown. The page re-runs the jobs.php query
  for that field (`jobs.php?field=`) and redraws a bar chart of its 15 biggest jobs by
  projected change 2025 to 2035.
- The user decides what counts as "exposed to AI": Very high only, High and up, or
  Moderate and up. The headline sentence and the bar colors update, and the headline
  compares the projected change of exposed jobs against the rest of the field.
- A search box filters the bars to job titles that match what the user types.
- Example: in Engineering & Architecture, "High and up" marks 35 of 36 jobs as
  exposed (+4.7% vs +2.6%). "Very high only" drops that to 11 (+5.0% vs +4.5%).

Frying pan, on the home page: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/index.html#pan-heading

- Each piece of the pan is one of the 21 job fields, sized by 2025 employment
  (fields.php). Clicking a piece zooms the pan into that field and fills it with one
  bubble per job (jobs.php?field=). Clicking a bubble opens that job's live numbers:
  employment, projected change, median wage, exposure rating and observed AI use.
  All categories brings the user back.

Chart 2c, on the data page: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#t2

- A bubble chart of predicted exposure against observed AI use, one bubble per field.
  Typing in the search box finds a field or job; clicking a field redraws the chart
  with that field's jobs on the same axes, and All fields goes back.

## 6. Core back end database

- Database: `ellenjun_aijobs` on webdev.iyaserver.com, hosted by Ellen.
- Read-only site account: `ellenjun_site` (SELECT only, used by the php feeds).
- Schema screenshot: [NEED: Ellen, phpMyAdmin Designer view screenshot]
- Tables:
  - `aijobs_categorized`: 831 US occupations, with 2025 and 2035 employment, projected
    change, median wage, education, experience and an AI exposure rating (Low to Very high).
  - `observed_ai_use`: Anthropic Economic Index observed exposure for 755 of those
    occupations. [NEED: confirm imported, see db/m3-imports.sql]
  - `grad_outcomes`: NY Fed recent-grad unemployment, underemployment and wages for 73
    majors, each mapped to one of our 21 job fields. [NEED: confirm imported]
- Core views and SELECTs:
  - exposure.php, fields.php, experience.php: aggregate SELECTs (COUNT, SUM, AVG,
    share rated High or Very high) grouped by exposure level, field and experience. Same
    math as `exposure_summary`, `field_summary` and `experience_summary` in db/views.sql.
  - Ellen's views: `view_ai_exposure_summary`, `view_category_summary`,
    `view_wage_by_ai_exposure`, `view_job_growth_details`, `view_openings_by_category`,
    plus one view per field (`v_tech`, `v_healthcare`, ...).
  - `exposure_observed` and `field_observed` join `observed_ai_use` to
    `aijobs_categorized` on Occupation, so each exposure level and field gets the average
    real AI use next to the government rating.
  - `major_summary` joins `grad_outcomes` to `aijobs_categorized` on field, putting each
    major's grad outcomes next to its field's share of high-exposure jobs.
- How the data was combined: the government-style rating says which jobs AI could do.
  Anthropic's data says how much people actually use AI on them. The NY Fed data says how
  grads heading into those fields are doing. Joining all three on occupation and field is
  the cross-reference a single dataset can't give.
- Data cleaning: Ellen's numbers are stored as text with thousands separators ("58,130"),
  and 6 wages are a dash character instead of a number. The feeds parse them with CAST(NULLIF(REPLACE(...))) so averages
  aren't thrown off.

## 7. Critical analysis of premise, assertions and conclusions

[NEED: group. Starting points that are already true of our data:]

- The exposure levels are relative quarters (213, 206, 206, 206 occupations), so "Low"
  means low compared to other jobs, not zero exposure.
- Observed use comes from one company's assistant (Claude), so it undercounts work done
  with other AI tools.
- Averages are per occupation, so a small occupation counts as much as a huge one.
- Employment numbers are projections, not measured outcomes.
- Mapping each major to one field is our own judgment call. A CS grad doesn't only
  go into Tech.

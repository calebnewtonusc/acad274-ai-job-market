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

Three core assertions (the home page's three stat cards are the current candidates):

1. Real AI use is concentrated at the very top of the exposure scale. Occupations rated
   Very high average 0.241 observed use, against 0.060 one step down at High.
   Source: Anthropic Economic Index joined to Ellen's 831 occupations.
   URL: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#t1
2. Exposed jobs aren't projected to shrink. Every exposure level averages positive
   projected growth 2025 to 2035 (Low +0.2%, Moderate +2.8%, High +3.4%, Very high
   +2.0%). URL: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#t1
3. Recent CS grads are struggling more than average: 7.0% unemployment against 4.2%
   for all majors (NY Fed). URL: https://calebnew.webdev.iyaserver.com/acad274/ai-jobs/data.html#t3

[NEED: group decides whether these are the final three]

## 4. Narrative explanation and link

[NEED: Mikayla's storyboards become this. Describe each step: what the user sees,
what they click or hover, what animates, timings.] URL: [NEED]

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

[NEED: any other interactive pieces the group builds]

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

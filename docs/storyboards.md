# Storyboards: Final Build narrative sequence

M3 deliverable: "Link to a doc with Storyboards for a Final Build Narrative Sequence (can be hand-drawn)". The Google Doc is the graded copy: https://docs.google.com/document/d/17poJwDXXgr6mnzvVpZAdVCwFtmQlQpB2uF5MPA_Ufp8/edit. This file mirrors it so the build can follow it.

Spec: "Plan out a sequence (potentially similar to the animated presentation lab) in which a user would be led through a series of timed and scripted out sequences. Then storyboard (can be hand-drawn) each step, including timings and notes or text and interactions."

## The scenario

- Who: a USC student picking a major or a first job, opening the site for the first time.
- How it starts: the Start button on narrative.html (and a "Watch the 80 second version" link on the home page in the final build).
- What they leave with: the site's claim in one sentence (the AI exposure rating and real AI use don't match), and the explorer open on their own field.
- Length: about 80 seconds over 7 frames. Back, Pause and Next on every frame, so nobody is stuck waiting.
- Built with the course pattern: jQuery animate(), fadeIn, delay and chained setTimeout (Weeks 8 and 15), with Chart.js update() for the chart changes. Same data as the live feeds.
- Audio is optional: one short mp3 per frame, triggered when the frame starts, with the same words shown on screen.

## Frame 1. Title card

- Time: 0:00 to 0:05 (5 s)
- On screen: Full-width cream panel, Crisp logo top left, one question centered, a Start button under it.
- Text:
  - "AI was predicted to change some jobs more than others. Is it actually being used on them?"
- Animation:
  - Question fades in while its font-size grows 24px to 40px (animate opacity + fontSize, 800 ms).
  - Start button slides up 40px into place (animate top, 400 ms, delay 600 ms).
- Interaction:
  - Start begins the sequence. With no click it starts on its own at 0:05.
- Data: None.
- Audio (optional): clip01.mp3 reads the question.

## Frame 2. The prediction

- Time: 0:05 to 0:17 (12 s)
- On screen: Bar chart in the chart 1a style: one bar per AI exposure level, Low to Very high, in the exposure color ramp.
- Text:
  - 0:08 pop-up: "A government-style rating sorts 831 US occupations into four AI exposure levels."
  - 0:12 pop-up: "It's a prediction. It says which jobs AI could do, not which ones it's doing."
- Animation:
  - Bars grow from 0 to 213, 206, 206, 206 occupations (Chart.js animation, 1200 ms).
  - Level labels slide in from the left (animate left -60px to 0).
- Interaction:
  - Back, Pause and Next buttons on every frame from here on.
- Data: exposure.php, Jobs column (live).
- Audio (optional): clip02.mp3 reads both pop-ups.

## Frame 3. The reality

- Time: 0:17 to 0:31 (14 s)
- On screen: Same chart. The bars switch from occupation counts to average observed AI use, 0 to 1.
- Text:
  - 0:19 pop-up: "Now the same four levels by how much people actually use AI on those jobs' tasks."
  - 0:24 callout: "0.241 vs 0.060. One step down from Very high, real use drops about fourfold."
- Animation:
  - Bars morph to 0.001, 0.008, 0.060, 0.241 (chart.data update + chart.update(), 1000 ms).
  - At 0:23 the High and Very high bars pulse an accent outline 3 times.
  - The callout slides in from the right edge (animate right, 500 ms).
- Interaction:
  - Hovering a bar shows its job count (180 jobs for High, 190 for Very high).
- Data: exposure.php observed columns. Live once Ellen runs db/m3-imports.sql, snapshot until then.
- Audio (optional): clip03.mp3.

## Frame 4. Where the prediction and real use split

- Time: 0:31 to 0:47 (16 s)
- On screen: Table 2 as a 21-row field list, two numbers per row: share rated High or Very high, and observed use.
- Text:
  - 0:33 pop-up: "Engineering & Architecture and Tech are both almost entirely high exposure (97.2% and 100%)."
  - 0:39 pop-up: "But real AI use on Tech work is nearly 10 times higher: 0.369 against 0.038."
- Animation:
  - All 21 rows drop in one after another (60 ms apart, chained setTimeout).
  - Every other row fades to 0.3 opacity. The two highlighted rows grow from 28px to 44px tall.
- Interaction:
  - A "Show all fields" toggle brings the other 19 rows back.
- Data: fields.php HighExposurePct (live) and AvgObservedUse (live after the import).
- Audio (optional): clip04.mp3.

## Frame 5. What recent grads are seeing

- Time: 0:47 to 0:59 (12 s)
- On screen: Horizontal bars in the chart 3a style: Computer Engineering, Computer Science, All majors (in slate).
- Text:
  - 0:49 pop-up: "Recent grads in the two most exposed tech majors are out of work more often: 7.8% and 7.0% against 4.2% for all majors."
  - Fine print: "Ages 22 to 27, NY Fed. This doesn't prove AI caused it. It's the question the rest of the site lets you test."
- Animation:
  - Bars grow left to right one at a time, 500 ms apart (setTimeout chain).
  - A dashed line draws across at 4.2% (animate width 0 to 100%).
- Interaction:
  - Next.
- Data: majors.php (major_summary view). Live once Ellen runs db/m3-imports.sql, snapshot until then.
- Audio (optional): clip05.mp3.

## Frame 6. Your turn

- Time: 0:59 to 1:14 (15 s)
- On screen: The field explorer from data.html#explore, with a small round demo cursor on top of it.
- Text:
  - 1:01 pop-up: "Pick your field."
  - 1:06 pop-up: "Change what counts as exposed."
  - 1:10 pop-up: "Search a job you want."
- Animation:
  - Cursor moves to the Field menu (animate left/top, 700 ms) and picks Healthcare. Headline reads 37.1% of jobs High and up.
  - Cursor moves to "Very high only". The explorer redraws for real and the bars recolor.
  - Cursor types "nurse" in the search box, one letter every 120 ms.
- Interaction:
  - "Try it yourself" closes the sequence and jumps to data.html#explore.
- Data: jobs.php?field=Healthcare (live).
- Audio (optional): clip06.mp3.

## Frame 7. End card

- Time: 1:14 to 1:20 (6 s)
- On screen: Three cards in a row (stacked on a phone), then two buttons.
- Text:
  - 1. The rating and real use split above High: 0.241 vs 0.060.
  - 2. Fields rated equally exposed see very different real use: Tech 0.369, Engineering & Architecture 0.038.
  - 3. Recent Computer Science and Computer Engineering grads are out of work more than average: 7.0% and 7.8% vs 4.2%.
- Animation:
  - The cards slide up 30px into place, 300 ms apart.
- Interaction:
  - Replay starts at Frame 1. Explore the data goes to data.html.
- Data: Same numbers as Frames 3 to 5.
- Audio (optional): clip07.mp3 reads the three takeaways.

## Open for the group

- Mikayla owns storyboards on the team sheet. This is a typed first draft to redraw by hand or edit, not a final.
- Frames 3 and 5 use the observed-use and majors numbers, which go live only after Ellen runs db/m3-imports.sql.
- Group call: do we record the mp3 clips, or captions only?

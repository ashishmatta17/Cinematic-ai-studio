---
name: documentary-demo
description: Build and verify a short offline documentary from a validated scene plan.
---

1. Start with demo.json. Duplicate it as data/story.json after creating data/. Keep the sample disclaimer for hypothetical numbers. Check the calculation and sources before scripting real claims.
2. Arrange scenes in playback order. Choose one visual per idea. Use title for the opening, map for a schematic connection, chart for comparison and stat for the takeaway. Keep text short. Allow at least three seconds per scene.
3. Keep budgetCents at zero. Run npm test then npm run demo -- data/story.json on the Linux worker. Never send the plan or secrets to external services.
4. Look for Ready and review data/latest.mp4 for readability, pacing, arithmetic, clipping and route labels. Compare ffprobe frame count with the sum of each scene's rounded seconds times fps.
5. After failure inspect the printed job folder and console output. Correct invalid input or fix the dependency, then repeat the same command. Preserve data/ between runs. Archive approved output separately before starting another project.

For comparisons based on source notes, start from research.json and run npm run plan with the input path. Check review.txt against each original publication, including dates, units and geographic scope. Keep the generated draft ID when editing narration. Review again after revision, then render the printed film.json path. Treat editor-request.json as an offline preview only.

For a simulated director pass, run npm run story against a reviewed research file. Verify source flags, proposed visuals and the timing of the opening question and payoff. Use the printed preview command only after editorial review. Keep API transport disconnected and leave any unresolved reservation intact for investigation.

For voice rehearsal, run npm run voice with the reviewed input file. Check the delivery guide and estimated subtitle cues. Import only authorized local recordings under data, then use the new film plan. Verify timings, note any estimated cues and preserve the zero-dollar limit. Do not submit the request examples.

For visual planning, run npm run visuals after reviewing the storyboard. Verify the rights record and actual fit of every selected clip. Check that illustrative art cannot be mistaken for evidence. Review assets.json before rendering. Treat Pexels and fal.ai proposals as offline previews only.

For the integrated three-minute prototype run npm run documentary. Review growth.json against Table E and check the narrative in src/growth.ts if inputs change. Verify 4,320 decoded frames and 180 seconds, then repeat to check cache reuse. A restart repeats an unfinished render. Keep any private media under data.

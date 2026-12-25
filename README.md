# Cinematic AI Studio · Phase 2.6

[Download the 12-second sample](examples/demo.mp4) to see the result first. On GitHub, select **Download raw file**. This silent, made-up example shows how a freight bill can rise by 30%. FFmpeg creates the moving grain. Remotion draws the titles, schematic route, bars, counter, captions, fades and camera motion.

## Watch the three-minute documentary

[Download Who won the growth race?](examples/growth.mp4) and select **Download raw file** on GitHub. The film follows a grocery chain deciding where to expand. Texas added the most residents from 2010 to 2020. Utah had the highest percentage growth. Both rankings come from the [Census Bureau’s Table E](https://www2.census.gov/programs-surveys/decennial/2020/data/apportionment/apportionment-2020-tableE.xlsx).

## Phase 2.6 production preset

Run npm run production-plan to create a 1920x1080 film plan and production.forecast.json. The forecast uses example rates for planning and records zero actual spend. Run npm run production-render on a machine with at least two CPU cores to render the full three-minute H.264 file.

The production preset keeps the verified 18-scene timeline and all source-linked captions. It does not add narration or paid media. Review the forecast and source record before using the output commercially.

This prototype is silent with on-screen captions. The store scenario and artwork are illustrative. The [recording guide](examples/growth-guide.txt) and [timed subtitles](examples/growth.srt) accompany the film. A human-authored 18-scene script in src/growth.ts builds on the offline director’s research and shot structure. The charts calculate gains and rates from [five selected state records](growth.json). National ranks refer to the full published table. Check all script claims against the source again if you change the inputs.

### Run the complete example

- **On Windows or Mac**, download and extract the project ZIP. Start Docker Desktop in Linux container mode. Double-click Make Documentary.cmd on Windows or Make Documentary.command on Mac. If your system blocks scripts, use the Linux worker method below or watch the download first.
- **On a Linux worker**, follow the dependency setup below and run `npm run documentary`. The first setup downloads software. Production uses local files and no API keys. To use n8n, import n8n-documentary.json, set your SSH worker credential and adjust the project path before executing manually.
- **After a successful run**, open **data/growth/film.mp4**. This folder also contains the shot list, sources, asset manifest, recording guide, offline voice requests, scene plan and subtitles. The render also replaces data/latest.mp4. Save copies before changing the story.

If interrupted, rerun the same command. Completed work is reused. A partial video restarts at the beginning of the render stage. A completed repeat uses the cached video. The schedule is fixed at three minutes and 24 frames per second. No scheduler, hosting, paid provider or publishing service is started.

For optional local media on Linux, set STUDIO_CATALOG to a reviewed catalog path and STUDIO_RECORDINGS to a folder of approved recordings using the instructions below. Each setting is optional. Use the request keys in data/growth/requests.json. Timings are estimates until recordings are supplied. A clip that exceeds its scene including the delivery pause stops the run. The worker does not trim speech to fit.

## Make a visual preview

[Download the 66.5-second film](examples/visuals.mp4) or [review the scene and asset list](examples/visual-assets.json). This silent Census example uses original animated illustrations. The skyline, globe, ledger and coast are illustrative. They do not depict real locations, boundaries or original Census documents.

On the Linux worker described below, run **npm run visuals**. Open the printed **assets.json** to review the chosen backgrounds and camera moves. Then run the printed preview command and open **data/latest.mp4**. The worker preserves the timed captions and draws charts directly from the research plan. No accounts, keys or media downloads are required.

### Use your own footage

1. Create **data/clips** and copy [catalog.json](examples/catalog.json) into it. Put the corresponding video files beside it. Use H.264 landscape MP4s up to 150 MB with simple filenames such as skyline.mp4.
2. Record the actual creator, original source, license reference, tags and cost in cents. Check usage rights, required credits, model releases and commercial terms yourself. Set approved to true only after checking. Keep the evidence separately. The worker relies on your declaration and does not automatically add credits to the film.
3. Run `npm run visuals -- research.json data/clips/catalog.json`. Review the new asset list and render using the printed command. To include existing narration, append the recording folder as the last argument. Use `npm run visuals -- research.json - data/recordings` for narration with original illustrations.
4. The selector considers approved, zero-cost clips at least 1280×720 and long enough for the scene. It ranks exact tag matches against the art, shot type, topic and title, then prefers higher width. Each clip is used once. Unmatched scenes use original artwork. Charts always stay on a grid. Missing or invalid approved files stop the import so you can correct them.

**Provider status.** Pexels search parameters and fal.ai prompts are offline proposals. The response readers are tested with simulated data. Remote results have no automatic rights approval. Unknown fal.ai prices stay blocked. No provider transport or credentials are enabled. The asset list distinguishes proposed requests from selected media. Original audio in footage is muted. Keep data and public private because both can contain working media copies.

## Rehearse the narration

[Read the recording guide](examples/voice-guide.txt), [download the subtitles](examples/voice.srt) or [watch the silent caption rehearsal](examples/voice.mp4). The small gaps between captions allow the narrator to pause.

On a Linux worker with the setup below, run **npm run voice**. Open the printed guide.txt file. Read each line at the suggested pace, then run the preview command printed beneath it. For a different research file use `npm run voice -- data/my-story.json`. Review the sources and script with **npm run story** first.

The guide contains delivery notes for the question, context, numerical reveals, contrast and ending. The rehearsal makes no audio. It estimates caption timing, including extra time for large numbers. The same schedule drives the on-screen text, captions.json and subtitles.srt. In a player, leave external subtitles off when viewing the preview because the text already appears on screen.

### Add existing recordings on Linux

1. Create a **data/recordings** folder. Use only recordings you have permission to use. Keep the originals safe.
2. Open the generated **requests.json**. For each line, copy its key into the filename. Use the full key followed by **.mp3** for a recording or **.json** for a saved ElevenLabs MP3 response with audio_base64 and original character alignment. Supply exactly one file per key. Do not add extra pauses at the end. The worker adds them.
3. Run `npm run voice -- research.json data/recordings` and then the new preview command. Open data/latest.mp4. Check the result by ear before publishing. The MP3 must fit within a minute including the pause. Long passages need shorter scenes.
4. The worker reads actual clip lengths with FFmpeg. Plain MP3s use estimated phrase boundaries. Saved timestamps must match the script exactly. If a file is missing or damaged, restore the original and repeat the import. The worker verifies cached recordings before rendering.

Requests are offline examples for ElevenLabs. The worker never sends them or reads an API key. **budget.json** shows a hypothetical 10 cents per thousand characters for comparison only. The spending limit and actual API cost remain zero. Local recordings and working copies under data and public are private working files. Do not publish these folders or expose a development server with private recordings.

## Try the simulated documentary director

[Read the storyboard](examples/storyboard.txt) or [download the 57-second silent preview](examples/storyboard.mp4). The example asks whether the U.S. and Puerto Rico grew together. It introduces the scope of the national count, shows the two trends, and returns to the opening question.

On the Linux worker, run **npm run story** after setup. This uses the supplied Census notes. For your own count comparisons, follow the research instructions below and run `npm run story -- data/my-story.json`. No keys are required.

1. Open the printed **review.txt** path. Read the hook, narration, shot directions, pacing and source warnings. For each note, check the linked publication, especially geography, years and whether numbers are actuals or forecasts.
2. Compare **storyboard.json** with **research.json** in that job folder. The visual field describes the intended production shot. The preview field describes what will actually render. Proposed maps and footage use title cards and generated grain until suitable media is available.
3. Run the printed preview command. Open **data/latest.mp4**. Timing is estimated from narration length. The speaker and footage providers remain disconnected.

The simulation organizes supplied notes by topic, rejects conflicting subjects and reversed years, and flags single-domain sourcing, potential projections, rewrites and causal language. It cannot confirm credibility, causality, copyright permissions or audience retention. Research discovery and independent verification still require editorial work.

### OpenRouter development status

**No network transport is enabled.** The program creates an OpenRouter chat completions request and passes it to a local simulator. The optional second argument after the input path selects a model identifier for request testing, for example `npm run story -- research.json simulation/alternate`. Changing the name changes the request and cache key. All names use the same simulator. Keep private inputs and generated requests out of Git.

The job folder contains the request, response, reservation and budget. The runtime rejects any positive estimate before dispatch. An illustrative estimate uses assumed rates of $1 per million input tokens and $3 per million output tokens. It uses serialized input bytes plus a margin and the output cap. These are example prices and a rough planning estimate. Actual simulation cost is zero.

Repeated requests reuse the cached response. A reservation without a response stops repeat submission. Inspect it before recovery. A malformed or truncated response cannot produce an approved render plan. Before live use, implement authenticated transport, trusted current model pricing, cumulative spending reservations, actual charge reconciliation and explicit approval. Do not enable live use by editing a model name or adding a key.

## Turn research notes into a documentary draft

[Read the timed script](examples/census-review.txt) or [download the 48-second preview](examples/census.mp4). This example uses the [U.S. Census Bureau’s 2020 results](https://www.census.gov/newsroom/press-releases/2021/2020-census-apportionment-results.html). The U.S. count covers the 50 states and D.C. Puerto Rico is reported separately.

With the Linux setup below, run `npm run plan`. The command prints the location of **review.txt** and the exact command to render a silent preview. Read the review before rendering. Each plan gets its own folder under data/plans. Identical inputs regenerate the same files, so keep edits in a separate copy.

1. Copy **research.json** to **data/my-story.json**. Replace the title, question and notes. Each note compares two positive whole counts up to nine digits. Use matching period labels in chronological order and the same units. For instance, compare customer counts across two years.
2. Record the publisher, publication date, HTTPS link and source ID. Include a short excerpt containing both counts. Use the same source ID in the note. The planner selects notes with the requested topic in file order, ignoring letter case.
3. Run `npm run plan -- data/my-story.json`. Check the calculations, source links, units, dates, context and wording in **review.txt**. Read the narration aloud. Timing is an estimate based on words per minute.
4. To revise narration, copy **draft.json** from that plan folder to **data/edit.json**. Change only the narration lines. Run `npm run plan -- data/my-story.json data/edit.json`. Review the new output. Revisions adjust timing. The original captions and facts stay fixed. To change them, edit the input notes and regenerate.
5. Run the printed render command. The movie appears at **data/latest.mp4**. It is silent. Recording and publication are separate steps.

The local planner uses templates and arithmetic. You supply the research. It checks numeric matches in excerpts but cannot authenticate sources, validate interpretation or detect all misleading rewrites. Check the original publications before recording. The generated **research.json** contains evidence and a timed script. **film.json** feeds Remotion. **editor-request.json** previews a possible future AI editing request. No requests are sent and no keys are used. Keep these files private if your inputs are sensitive.

## One-minute film

[Download The voyage of a crate](examples/minute.mp4) and choose **Download raw file** on GitHub. This silent 1080p example uses fictional numbers to explain why a freight rate increase affects the total price by a smaller percentage.

To make your own copy with Docker Desktop running, extract the project ZIP first. Double-click **Make Film.cmd** on Windows or **Make Film.command** on Mac. The first run builds the worker and may take several minutes. If your computer blocks the launcher, use the two commands below from the extracted folder in Terminal or PowerShell.

```sh
mkdir data
docker compose run --build --rm worker npm --prefix /home/node run demo -- minute.json
```

Skip mkdir if data already exists. Wait for **Ready** before opening data/latest.mp4. Edit minute.json to change this film. A new launch rebuilds the image when the plan changes. If you interrupt a render, launch again. The worker reuses completed assets, restarts the unfinished stage and keeps the previous video until the replacement is ready. It needs a new launch after a power loss.

For a Linux worker with the dependencies below, use `npm run demo -- minute.json`. For Docker troubleshooting, `docker build --build-arg VERIFY_RENDER=1 -t studio-test .` exercises the short render inside the build and discards its temporary media. A separate container launch still needs free space, especially with Docker’s VFS storage driver.

## Make the 12-second demo

Use a computer with Docker Desktop running in Linux container mode. Download the branch as a ZIP, extract it and open a terminal in the folder containing compose.yaml. Run each line in order.

```sh
mkdir data
docker compose run --rm worker
```

The first run needs internet to install free software and a rendering browser. Wait for **Ready**, then open **data/latest.mp4**. No account keys or editing software are needed. The worker runs on your computer or an existing Linux server without ChatGPT or Codex. No hosting is included.

Open **demo.json** in a text editor. Change the first title inside the quotation marks, save and run the second command again. Keep quotes and commas intact. Save a separate copy of any video you like because the next successful run replaces latest.mp4. After updating code, run `docker compose build` first.

- Scenes play in order. Each has a title, caption and duration in seconds. Frames round to the nearest whole frame per scene. Width sets the 16:9 size. Keep 1280 and 24 fps to start.
- A title uses a generated MP4. Leave grain.mp4 in place. The public folder is disposable and gets overwritten. Keep originals elsewhere.
- A map uses x and y fractions measured from the top left. Keep points away from the edges. A chart takes 2–6 positive bars. A stat takes a nonnegative integer and unit. Check that captions match any changed values.
- If validation fails, read the field path and restore the last edit. If Docker reports permission denied, make data writable by the container user (UID 1000 on Linux). If download fails, check connectivity and retry. A previous latest.mp4 may remain after an error.

## Standalone Linux worker for limited disk space

This alternative runs the 12-second demo without a host Node install or any online AI service. Use a Linux machine with Docker Engine, Compose v2, Bash, Python 3 and flock. The initial build needs internet, free disk for temporary build layers, and about 2 GB available in /dev/shm. Plan for extra memory during rendering. On VFS hosts Docker makes full copies of the image at startup.

From the project folder run these commands one at a time.

```sh
scripts/build-compact.sh
scripts/run-compact.sh
```

Open **data/compact.mp4** after Ready. Repeat just the second command to recover after a shutdown. Rebuild after editing demo.json or the code. The worker has no network access. It restores compressed dependencies to a temporary memory filesystem on each start. The launcher copies out the movie and removes the stopped container. Checkpoints and media remain in the Docker volume **cinematic-compact_output**. Keep this volume and avoid deleting volumes when cleaning up.

The build flattens a trusted local Dockerfile export into one image. Use only your own export. On very small VFS hosts the original build cache can crowd out the runtime. Check `docker buildx du --verbose` and `df -h`. Only reclaim identified, unused build caches for this project. On the test machine we reclaimed the project’s redundant build layers between export and import. For that split procedure, use the following in place of the build script.

```sh
docker build --output type=tar,dest=/dev/shm/studio-runtime.tar .
# Review project cache usage here before importing.
TMPDIR=/dev/shm scripts/import-compact.sh /dev/shm/studio-runtime.tar
```

Remove the temporary export after import. A corporate proxy can supply its public CA with the Docker build option `--secret id=proxy_ca,src=/path/to/ca.crt`.

For n8n, import **n8n-compact.json** after building on the worker. Select your SSH private key credential in Render, replace /opt/cinematic-ai-studio with the actual project folder and click **Execute Workflow**. Use a restricted account with permission to run the launcher. Verify code 0 and Ready in the SSH output. The video stays on the worker. No automatic scheduling is enabled.

## Linux worker and tests

Use Node 24, npm, FFmpeg with libx264, ffprobe, flock and Chrome system libraries (see Dockerfile). From the extracted project folder run

```sh
npm ci
npx remotion browser ensure
npm test
npm run demo
```

For a separate plan use `npm run demo -- data/story.json`. Tests type-check and cover schema, timing, spending limits, retries and cache integrity. The renderer validates frame count before publishing. Use SKILL.md for review.

## Optional n8n starter

Only if you already have n8n and a Linux worker, complete the Linux setup on that worker. Import n8n.json via **Import from File**. Open Render, select an SSH credential stored in n8n for a restricted worker account, and adjust /opt/cinematic-ai-studio to the project path. Ensure npm is available in noninteractive SSH. Choose **Execute Workflow** and check stdout for Ready and exit code zero. The file stays on the worker. The trigger is manual. Nothing schedules uploads or provisions servers.

## Recovery and future providers

Keep data on persistent local disk. One flock lock serializes runs. Each job folder is keyed by plan, asset recipe, renderer sources and dependency lock. JSON checkpoints are replaced atomically. Rerunning verifies SHA-256 hashes, reuses successful assets and movies and restarts interrupted stages. Retries are additional attempts per stage per invocation. There is no mid-frame resume, distributed queue or automatic cleanup.

src/schema.ts defines inputs and timeline. src/index.tsx and components.tsx build scenes. src/jobs.ts defines cost checks, checkpoints and a provider interface. src/render.ts wires only the zero-cost local generator. The example environment file documents future keys and is never loaded. Raising budgetCents cannot enable spending.

Future adapters can supply OpenRouter scripts, fal.ai visuals, Pexels footage and ElevenLabs narration. Before enabling paid requests, persist quoted cents against the job cap under lock, use stable request IDs, reconcile unknown outcomes before retrying and record actual charges. The current cost check only handles the local quote. Never commit credentials.

Before commercial use, review Remotion licensing and replace the test render flag with the applicable production settings. Verify factual sources, rights, narration timing and long-form capacity before scheduling production.

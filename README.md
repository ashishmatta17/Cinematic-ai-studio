# Cinematic AI Studio · Phase 1.5

[Download the 12-second sample](examples/demo.mp4) to see the result first. On GitHub, select **Download raw file**. This silent, made-up example shows how a freight bill can rise by 30%. FFmpeg creates the moving grain. Remotion draws the titles, schematic route, bars, counter, captions, fades and camera motion.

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

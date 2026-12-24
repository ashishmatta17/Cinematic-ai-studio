# Working in Cinematic AI Studio
- Work on a development branch. Keep the example short and explicitly illustrative.
- Read SKILL.md before changing the production workflow. Validate JSON in src/schema.ts before performing work.
- Keep render components deterministic and frame-driven. Use local media. Keep credentials, job records and generated working files outside Git and the Docker build.
- Keep paid calls disabled. Future providers must enforce a persisted reservation before submission and reconcile uncertain outcomes before retrying.
- Run npm test and npm run demo. Verify frame count, inspect screenshots and rerun for a cache hit. Document any skipped checks. Only update the small example MP4 intentionally.

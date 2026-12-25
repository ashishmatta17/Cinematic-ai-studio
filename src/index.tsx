import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  Composition,
  Sequence,
  registerRoot,
  useVideoConfig,
} from "remotion";
import {
  Camera,
  Caption,
  Chart,
  Fade,
  Footage,
  RouteMap,
  Statistic,
  Title,
} from "./components";
import { project, timeline, type Project } from "./schema";
import { Backdrop } from "./backdrop";
import demo from "../demo.json";

function Voice({
  voice,
}: {
  voice: NonNullable<Project["scenes"][number]["voice"]>;
}) {
  const ms = (1000 * useCurrentFrame()) / useVideoConfig().fps;
  const cue = voice.cues.find((c) => c.startMs <= ms && ms < c.endMs);
  return (
    <>
      {voice.audioHash && <Audio src={staticFile(voice.audioHash + ".mp3")} />}
      {cue && <Caption text={cue.text} />}
    </>
  );
}

function Film({ film }: { film: Project }) {
  const { width } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#041219" }}>
      {timeline(film).shots.map(({ scene: s, start, duration }, i) => (
        <Sequence
          key={i}
          from={start}
          durationInFrames={duration}
          name={s.title}
        >
          <div
            style={{
              width: 1280,
              height: 720,
              flexShrink: 0,
              transformOrigin: "top left",
              transform: "scale(" + width / 1280 + ")",
              position: "relative",
              color: "#fff6e6",
              fontFamily: "sans-serif",
              textShadow: s.background ? "0 2px 12px #031216" : undefined,
            }}
          >
            <Fade duration={duration}>
              <AbsoluteFill
                style={{
                  background:
                    "radial-gradient(ellipse at 25% 10%, #194550, #041219 80%)",
                }}
              />
              {s.background ? (
                <Backdrop spec={s.background} duration={duration} />
              ) : (
                s.kind === "title" && <Footage file={s.footage} />
              )}
              <div
                style={{
                  position: "absolute",
                  top: 60,
                  left: 80,
                  right: 80,
                  paddingBottom: 18,
                  borderBottom: "1px solid #608083",
                  letterSpacing: 5,
                  color: "#ffca79",
                }}
              >
                FIELD NOTES　 /　 {film.credit ?? "ILLUSTRATIVE EXAMPLE"}
                <span style={{ float: "right" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <Camera duration={duration}>
                <AbsoluteFill
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                  }}
                >
                  <Title text={s.title} hero={s.kind === "title"} />
                  {s.kind === "map" && <RouteMap {...s} />}
                  {s.kind === "chart" && <Chart {...s} />}
                  {s.kind === "stat" && <Statistic {...s} />}
                </AbsoluteFill>
              </Camera>
              {!s.voice && <Caption text={s.caption} />}
            </Fade>
            {s.voice && <Voice voice={s.voice} />}
          </div>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition
    id="Documentary"
    component={Film}
    defaultProps={{ film: project.parse(demo) }}
    calculateMetadata={({ props }) => {
      const film = project.parse(props.film);
      return {
        width: film.width,
        height: (film.width * 9) / 16,
        fps: film.fps,
        durationInFrames: timeline(film).frames,
      };
    }}
  />
));

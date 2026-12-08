# turing

**turing** is a lightweight desktop video workbench built for content creators. Instead of a heavy multi-track timeline editor, it focuses on fast cleanup and everyday cuts—trimming dead air, snipping out mistakes, covering corner watermarks, reframing aspect ratios, cleaning up voice/grain noise, and stripping metadata before publishing.

Under the hood, **turing** pairs a modular **Go + Wails v3** backend powered by **FFmpeg** and **FFprobe** with a tactile **React + TypeScript + Tailwind CSS** interface styled like an analog film-editing bench. It also includes a structured **Agent Skill Bench** (`internal/agent`) so AI planners can propose validated edits directly onto the UI without generating raw FFmpeg commands.

---

## Why turing Exists

Most video tools force creators into one of two extremes:
* **Full NLEs** (heavy timelines, keyframes, slow project setup) when you only need a 15-second trim, crop, or watermark cleanup.
* **Fragile CLI one-liners** where mistyping a filter graph or timestamp wastes an entire export.

**turing** bridges the two: visual playhead scrubbing and drag-box selection on top, backed by small, testable Go packages that choose between lossless stream-copy (`-c copy`) and clean H.264/AAC encoding automatically.

---

## Core Capabilities

* **Optical Gate & Reticle Preview:** Streams the active local video over a loopback HTTP range server (`internal/media`) so seeking is instant. Dragging directly across the video frame captures source pixel coordinates (`X, Y, W, H`) for cropping or watermark removal.
* **Trim & Middle-Segment Splice (`internal/trimcut`):** Set **Trim In** and **Trim Out** from the playhead, or excise a single middle segment (`Cut From` → `Cut To`). When no filters, audio changes, or middle cuts are active, **turing** uses `-c copy` for near-instant exports.
* **Watermark Removal & Creator Crop Presets (`internal/region`):**
  * **Watermark modes:** `delogo` interpolation or soft optical `gblur` overlay over a selected box.
  * **Frame cropping:** Exact pixel crop or one-click centered presets for **9:16** (Shorts/Reels/TikTok), **1:1** (Square), and **16:9** (Widescreen).
* **Video & Audio Cleanup (`internal/denoise`, `internal/toneaudio`):**
  * **Video denoise:** Optional spatial/temporal grain smoothing via `hqdn3d` (`light`, `medium`, `strong`).
  * **Audio cleanup:** Background hiss/hum reduction via `afftdn`, gain multiplier (`0.0×`–`2.5×`), or full audio mute.
* **Metadata & Device Log Stripping (`internal/metadata`):** Strips container metadata and auxiliary/log tracks (`-map_metadata -1`) on export.
* **Render & Download Flow (`internal/media`):** Renders the edited MP4 and lets you save directly into your `~/Downloads` folder with one click or pick a custom path via **Save As…**.
* **Future-Ready AI Agent Skill Layer (`internal/agent`):** Exposes declarative JSON-schema skills (`trim_and_cut`, `watermark_or_crop`, `denoise`, `tone_and_audio`, `strip_metadata`). Steps are validated and clamped against real video dimensions and duration from `ffprobe` (`internal/probe`) before updating the UI.

---

## How Data Flows Through the App

1. **Load Reel:** `VideoService.OpenVideo` opens a native file dialog, starts a local HTTP range server in `internal/media`, and inspects width, height, duration, and audio tracks via `ffprobe` (`internal/probe`).
2. **Edit Visually or via Skills:**
   * **Manual:** Scrub the video, mark trim points, drag a box on the frame, or toggle cleanup options in React (`App.tsx`).
   * **Agent / JSON Steps:** Pass structured `[]agent.Step` objects into `VideoService.ApplyAgentSteps`, which validates and clamps values into a `pipeline.Job` for human review.
3. **Render & Download:** `VideoService.RenderVideo` passes the `pipeline.Job` to `internal/pipeline`, which builds the FFmpeg arguments from each feature package and runs `ffmpeg`. Once complete, **Download** copies the finished MP4 to `~/Downloads`.

---

## Project Structure

```text
turing/
├── main.go                     # Wails v3 app initialization, window config & asset embed
├── videoservice.go             # Go methods bound to the React frontend via Wails v3
├── Makefile                    # Shortcut targets for dev, build, bindings, tests & typecheck
├── internal/
│   ├── media/
│   │   └── picker.go           # Native open/save dialogs, local HTTP stream & ~/Downloads copy
│   ├── probe/
│   │   └── probe.go            # ffprobe metadata inspection (width, height, duration, audio)
│   ├── trimcut/
│   │   └── segment.go          # Trim & middle-cut range validation and interval splitting
│   ├── region/
│   │   └── filter.go           # Watermark removal (delogo, blur) and crop filter builder
│   ├── denoise/
│   │   └── filter.go           # Video (hqdn3d) and audio (afftdn) noise-reduction filters
│   ├── toneaudio/
│   │   └── filter.go           # Color EQ, audio gain, and mute filter builder
│   ├── metadata/
│   │   └── strip.go            # Stream mapping and metadata/log stripping flags
│   ├── pipeline/
│   │   └── ffmpeg.go           # Composes feature configs into FFmpeg CLI execution
│   └── agent/
│       ├── skill.go            # Declarative skill catalog & JSON schemas
│       ├── planner.go          # Compiles agent steps into pipeline.Job with bounds clamping
│       └── runner.go           # Swappable Planner interface for LLM or local agents
└── frontend/
    ├── index.html              # Fonts & root mount
    ├── vite.config.ts          # Vite + React + Tailwind v4 + Wails v3 plugin config
    ├── bindings/               # Auto-generated Wails v3 TypeScript/JS bindings
    └── src/
        ├── App.tsx             # Workbench state & Wails RPC coordination
        ├── types.ts            # TypeScript interfaces mirroring Go structs
        ├── style.css           # Archival paper/ink palette & custom range sliders
        └── components/
            ├── TopBar.tsx      # File badge, Load Reel, Render Cut, Download & Save As
            ├── PreviewBench.tsx # Video monitor, timecode display & L-bracket drag box
            ├── TrimCutCard.tsx # Trim In/Out and middle-segment splice inputs
            ├── RegionCard.tsx  # Watermark mode, crop toggle, pixel coords & aspect presets
            ├── CleanupCard.tsx # Video/audio denoise, gain slider & metadata strip toggle
            └── AgentDrawer.tsx # Collapsible skill registry & JSON step tester
```

## GitHub Actions Builds

The **Build turing** workflow runs on pushes and pull requests, and can also be started manually from the repository's **Actions** tab. Its enabled matrix currently builds Windows x64, macOS Apple Silicon, and Linux x64 artifacts. Each run builds the frontend, runs the Go tests, bundles FFmpeg/FFprobe, and uploads downloadable artifacts named by platform. Artifacts are retained for 14 days.

The workflow reads the Go version from `go.mod` and uses Node.js 22. To run the same checks locally:

```sh
go test ./...
cd frontend
npm ci
npm run build
```

Release bundles include checksum-verified FFmpeg 9.1 and FFprobe executables beside the app (inside `Turing.app` on macOS). Turing searches these bundled locations before checking `PATH`, so a separate system FFmpeg installation is not needed. The Windows build comes from Gyan's FFmpeg builds; macOS and Linux use Martin Riedl's static builds. These builds enable GPL codecs such as x264, so redistributing them requires complying with FFmpeg and included-library license and source obligations.
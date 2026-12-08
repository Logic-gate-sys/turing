package main

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"turing/internal/agent"
	"turing/internal/denoise"
	"turing/internal/pipeline"
	"turing/internal/probe"
	"turing/internal/toolpath"
	"turing/internal/trimcut"
)

func TestApplyAgentStepsRoutesNaturalLanguagePlan(t *testing.T) {
	service := &VideoService{}
	result, err := service.ApplyAgentSteps(context.Background(), pipeline.Job{}, []agent.Step{
		{Skill: "natural_language", Args: map[string]any{"prompt": "mute audio"}},
	})
	if err != nil {
		t.Fatal(err)
	}
	if !result.PreviewJob.ToneAudio.Mute || result.Summary == "" {
		t.Fatalf("unexpected natural-language plan result: %#v", result)
	}
}

func TestBundledFFmpegExportWithoutPATH(t *testing.T) {
	if os.Getenv("TURING_E2E_BUNDLED_TOOLS") != "1" {
		t.Skip("set TURING_E2E_BUNDLED_TOOLS=1 to run bundled-tool integration test")
	}
	t.Setenv("PATH", "")

	ffmpegPath, err := toolpath.Resolve("ffmpeg")
	if err != nil {
		t.Fatal(err)
	}
	inputPath := filepath.Join(t.TempDir(), "sample.mp4")
	generate := exec.Command(
		ffmpegPath,
		"-hide_banner", "-loglevel", "error",
		"-f", "lavfi", "-i", "testsrc=size=320x180:rate=15:duration=2",
		"-c:v", "libx264", "-pix_fmt", "yuv420p", "-an",
		inputPath,
	)
	if output, err := generate.CombinedOutput(); err != nil {
		t.Fatalf("generate test video: %v: %s", err, output)
	}

	outputPath := filepath.Join(t.TempDir(), "trimmed.mp4")
	renderedPath, err := pipeline.Run(context.Background(), pipeline.Job{
		InputPath:  inputPath,
		OutputPath: outputPath,
		TrimCut:    trimcut.Config{StartSec: 0.2, EndSec: 1.8},
		Denoise:    denoise.Config{VideoLevel: "light"},
	})
	if err != nil {
		t.Fatalf("render using bundled ffmpeg: %v", err)
	}
	if _, err := os.Stat(renderedPath); err != nil {
		t.Fatalf("rendered video does not exist: %v", err)
	}

	info, err := probe.Inspect(context.Background(), renderedPath)
	if err != nil {
		t.Fatalf("inspect using bundled ffprobe: %v", err)
	}
	if info.DurationSec <= 0 || info.DurationSec > 1.8 {
		t.Fatalf("unexpected rendered duration: %f", info.DurationSec)
	}
}

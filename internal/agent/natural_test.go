package agent

import (
	"math"
	"strings"
	"testing"

	"turing/internal/denoise"
	"turing/internal/metadata"
	"turing/internal/pipeline"
	"turing/internal/probe"
	"turing/internal/region"
	"turing/internal/toneaudio"
	"turing/internal/trimcut"
)

func testJob() pipeline.Job {
	return pipeline.Job{
		TrimCut:   trimcut.Config{},
		Region:    region.Config{WatermarkMode: "none", W: 160, H: 64},
		Denoise:   denoise.Config{VideoLevel: "none"},
		ToneAudio: toneaudio.Config{Contrast: 1, Saturation: 1, Volume: 1},
		Metadata:  metadata.Config{StripAll: true},
	}
}

func TestPlanPromptBuildsTrimAndTonePlan(t *testing.T) {
	result, err := PlanPrompt(testJob(), probe.Info{DurationSec: 30}, "trim to 12 seconds and set brightness to 10%")
	if err != nil {
		t.Fatal(err)
	}
	if result.PreviewJob.TrimCut.EndSec != 12 {
		t.Fatalf("trim end = %v, want 12", result.PreviewJob.TrimCut.EndSec)
	}
	if result.PreviewJob.ToneAudio.Brightness != 0.1 {
		t.Fatalf("brightness = %v, want 0.1", result.PreviewJob.ToneAudio.Brightness)
	}
	if len(result.Steps) != 2 || !strings.Contains(result.Summary, "end at 12.00 seconds") {
		t.Fatalf("unexpected plan: %#v", result)
	}
}

func TestPlanPromptCalculatesCenteredCrop(t *testing.T) {
	result, err := PlanPrompt(testJob(), probe.Info{Width: 1920, Height: 1080}, "crop to 9:16")
	if err != nil {
		t.Fatal(err)
	}
	want := result.PreviewJob.Region
	if !want.CropEnabled || want.W != 608 || want.H != 1080 || want.X != 656 || want.Y != 0 {
		t.Fatalf("unexpected crop: %#v", want)
	}
}

func TestPlanPromptCombinesAudioAndVideoDenoise(t *testing.T) {
	result, err := PlanPrompt(testJob(), probe.Info{}, "reduce video and audio noise")
	if err != nil {
		t.Fatal(err)
	}
	if result.PreviewJob.Denoise.VideoLevel != "light" || !result.PreviewJob.Denoise.AudioClean {
		t.Fatalf("unexpected denoise plan: %#v", result.PreviewJob.Denoise)
	}
}

func TestPlanPromptAppliesRelativeToneAndVolumeChanges(t *testing.T) {
	base := testJob()
	base.ToneAudio.Brightness = 0.05
	base.ToneAudio.Volume = 1.25
	result, err := PlanPrompt(base, probe.Info{}, "increase brightness by 10% and reduce volume by 20%")
	if err != nil {
		t.Fatal(err)
	}
	if math.Abs(result.PreviewJob.ToneAudio.Brightness-0.15) > 0.000001 || result.PreviewJob.ToneAudio.Volume != 1 {
		t.Fatalf("unexpected relative changes: %#v", result.PreviewJob.ToneAudio)
	}
}

func TestPlanPromptReportsAmbiguousAndUnsupportedRequests(t *testing.T) {
	for _, prompt := range []string{"crop this", "trim it", "stabilize the video"} {
		_, err := PlanPrompt(testJob(), probe.Info{Width: 1920, Height: 1080}, prompt)
		if err == nil {
			t.Errorf("PlanPrompt(%q) unexpectedly succeeded", prompt)
		}
	}
}

func TestPlanPromptRejectsConflictingCropAndWatermark(t *testing.T) {
	_, err := PlanPrompt(testJob(), probe.Info{Width: 1920, Height: 1080}, "crop to 9:16 and blur the watermark")
	if err == nil || !strings.Contains(err.Error(), "can't be planned together") {
		t.Fatalf("expected clear conflict error, got %v", err)
	}
}

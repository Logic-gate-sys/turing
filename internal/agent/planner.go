package agent

import (
	"errors"
	"fmt"

	"turing/internal/pipeline"
	"turing/internal/probe"
)

func toFloat(v any) (float64, bool) {
	switch n := v.(type) {
	case float64:
		return n, true
	case float32:
		return float64(n), true
	case int:
		return float64(n), true
	case int64:
		return float64(n), true
	default:
		return 0, false
	}
}

func toInt(v any) (int, bool) {
	switch n := v.(type) {
	case int:
		return n, true
	case int64:
		return int(n), true
	case float64:
		return int(n), true
	default:
		return 0, false
	}
}

func toBool(v any) (bool, bool) {
	b, ok := v.(bool)
	return b, ok
}

func toString(v any) (string, bool) {
	s, ok := v.(string)
	return s, ok
}

func ApplySteps(base pipeline.Job, steps []Step) (pipeline.Job, error) {
	job := base
	for _, step := range steps {
		switch step.Skill {
		case "trim_and_cut":
			if v, ok := toFloat(step.Args["startSec"]); ok {
				job.TrimCut.StartSec = v
			}
			if v, ok := toFloat(step.Args["endSec"]); ok {
				job.TrimCut.EndSec = v
			}
			if v, ok := toFloat(step.Args["cutStartSec"]); ok {
				job.TrimCut.CutStartSec = v
			}
			if v, ok := toFloat(step.Args["cutEndSec"]); ok {
				job.TrimCut.CutEndSec = v
			}
		case "watermark_or_crop":
			if v, ok := toString(step.Args["mode"]); ok {
				job.Region.WatermarkMode = v
			}
			if v, ok := toBool(step.Args["cropEnabled"]); ok {
				job.Region.CropEnabled = v
			}
			if v, ok := toInt(step.Args["x"]); ok {
				job.Region.X = v
			}
			if v, ok := toInt(step.Args["y"]); ok {
				job.Region.Y = v
			}
			if v, ok := toInt(step.Args["w"]); ok {
				job.Region.W = v
			}
			if v, ok := toInt(step.Args["h"]); ok {
				job.Region.H = v
			}
		case "denoise":
			if v, ok := toString(step.Args["videoLevel"]); ok {
				job.Denoise.VideoLevel = v
			}
			if v, ok := toBool(step.Args["audioClean"]); ok {
				job.Denoise.AudioClean = v
			}
		case "tone_and_audio":
			if v, ok := toFloat(step.Args["brightness"]); ok {
				job.ToneAudio.Brightness = v
			}
			if v, ok := toFloat(step.Args["contrast"]); ok {
				job.ToneAudio.Contrast = v
			}
			if v, ok := toFloat(step.Args["saturation"]); ok {
				job.ToneAudio.Saturation = v
			}
			if v, ok := toFloat(step.Args["volume"]); ok {
				job.ToneAudio.Volume = v
			}
			if v, ok := toBool(step.Args["mute"]); ok {
				job.ToneAudio.Mute = v
			}
		case "strip_metadata":
			if v, ok := toBool(step.Args["stripAll"]); ok {
				job.Metadata.StripAll = v
			}
		default:
			return pipeline.Job{}, fmt.Errorf("unknown agent skill: %s", step.Skill)
		}
	}
	return job, nil
}

func ValidateAndApply(base pipeline.Job, info probe.Info, steps []Step) (pipeline.Job, []string, error) {
	job, err := ApplySteps(base, steps)
	if err != nil {
		return pipeline.Job{}, nil, err
	}

	var warnings []string
	if info.DurationSec > 0 {
		if job.TrimCut.EndSec > info.DurationSec {
			job.TrimCut.EndSec = info.DurationSec
			warnings = append(warnings, "Clamped trim end to video duration.")
		}
		if job.TrimCut.CutEndSec > info.DurationSec {
			job.TrimCut.CutEndSec = info.DurationSec
			warnings = append(warnings, "Clamped cut end to video duration.")
		}
	}

	if info.Width > 0 && info.Height > 0 {
		if job.Region.X < 0 {
			job.Region.X = 0
		}
		if job.Region.Y < 0 {
			job.Region.Y = 0
		}
		if job.Region.X >= info.Width {
			return pipeline.Job{}, warnings, errors.New("region X exceeds video width")
		}
		if job.Region.Y >= info.Height {
			return pipeline.Job{}, warnings, errors.New("region Y exceeds video height")
		}
		if job.Region.X+job.Region.W > info.Width {
			job.Region.W = info.Width - job.Region.X
			warnings = append(warnings, "Clamped region width to frame boundary.")
		}
		if job.Region.Y+job.Region.H > info.Height {
			job.Region.H = info.Height - job.Region.Y
			warnings = append(warnings, "Clamped region height to frame boundary.")
		}
	}

	return job, warnings, nil
}
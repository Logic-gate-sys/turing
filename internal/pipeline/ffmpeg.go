package pipeline

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"

	"turing/internal/denoise"
	"turing/internal/metadata"
	"turing/internal/region"
	"turing/internal/toneaudio"
	"turing/internal/trimcut"
)

type Job struct {
	InputPath  string           `json:"inputPath"`
	OutputPath string           `json:"outputPath"`
	TrimCut    trimcut.Config   `json:"trimCut"`
	Region     region.Config    `json:"region"`
	Denoise    denoise.Config   `json:"denoise"`
	ToneAudio  toneaudio.Config `json:"toneAudio"`
	Metadata   metadata.Config  `json:"metadata"`
}

func resolveFFmpeg() string {
	bin := "ffmpeg"
	if runtime.GOOS == "windows" {
		bin = "ffmpeg.exe"
	}
	if exe, err := os.Executable(); err == nil {
		candidate := filepath.Join(filepath.Dir(exe), bin)
		if _, err := os.Stat(candidate); err == nil {
			return candidate
		}
	}
	return bin
}

func Run(ctx context.Context, job Job) (string, error) {
	if job.InputPath == "" {
		return "", errors.New("input video path is required")
	}
	if job.OutputPath == "" {
		base := strings.TrimSuffix(filepath.Base(job.InputPath), filepath.Ext(job.InputPath))
		job.OutputPath = filepath.Join(os.TempDir(), base+"-turing.mp4")
	}

	ranges, err := job.TrimCut.ResolveRanges()
	if err != nil {
		return "", err
	}

	regVF, isComplex, err := job.Region.VideoFilter()
	if err != nil {
		return "", err
	}
	denoiseVF, err := job.Denoise.VideoFilter()
	if err != nil {
		return "", err
	}
	toneVF := job.ToneAudio.VideoFilter()

	var vfParts []string
	for _, part := range []string{regVF, denoiseVF, toneVF} {
		if part != "" {
			vfParts = append(vfParts, part)
		}
	}
	combinedVF := strings.Join(vfParts, ",")

	af, muted := job.ToneAudio.AudioFilter(job.Denoise.AudioFilter())
	hasCut := job.TrimCut.HasMiddleCut()
	needsReencode := combinedVF != "" || af != "" || muted || hasCut

	args := []string{"-y"}
	if len(ranges) == 1 {
		r := ranges[0]
		if r.StartSec > 0 {
			args = append(args, "-ss", strconv.FormatFloat(r.StartSec, 'f', 3, 64))
		}
		args = append(args, "-i", job.InputPath)
		if r.EndSec > 0 {
			args = append(args, "-to", strconv.FormatFloat(r.EndSec, 'f', 3, 64))
		}

		if !needsReencode {
			args = append(args, job.Metadata.StreamAndMetaArgs()...)
			args = append(args, "-c", "copy", job.OutputPath)
			return execFFmpeg(ctx, args, job.OutputPath)
		}

		if combinedVF != "" {
			if isComplex {
				args = append(args, "-filter_complex", combinedVF, "-map", "0:a?")
			} else {
				args = append(args, "-vf", combinedVF, "-map", "0:v", "-map", "0:a?")
			}
			args = append(args, "-c:v", "libx264", "-crf", "18", "-preset", "fast")
		} else {
			args = append(args, "-map", "0:v", "-map", "0:a?", "-c:v", "copy")
		}

		if muted {
			args = append(args, "-an")
		} else if af != "" {
			args = append(args, "-af", af, "-c:a", "aac", "-b:a", "192k")
		} else {
			args = append(args, "-c:a", "copy")
		}
	} else {
		r1, r2 := ranges[0], ranges[1]
		if r1.StartSec > 0 {
			args = append(args, "-ss", strconv.FormatFloat(r1.StartSec, 'f', 3, 64))
		}
		args = append(args, "-to", strconv.FormatFloat(r1.EndSec, 'f', 3, 64), "-i", job.InputPath)

		if r2.StartSec > 0 {
			args = append(args, "-ss", strconv.FormatFloat(r2.StartSec, 'f', 3, 64))
		}
		args = append(args, "-i", job.InputPath)
		if r2.EndSec > 0 {
			args = append(args, "-t", strconv.FormatFloat(r2.EndSec-r2.StartSec, 'f', 3, 64))
		}

		if combinedVF != "" {
			fc := fmt.Sprintf("[0:v]%s[v1];[1:v]%s[v2];[v1][v2]concat=n=2:v=1:a=0[outv]", combinedVF, combinedVF)
			args = append(args, "-filter_complex", fc, "-map", "[outv]")
		} else {
			args = append(args, "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[outv]", "-map", "[outv]")
		}

		if muted {
			args = append(args, "-an")
		} else {
			if af != "" {
				args = append(args, "-af", af)
			}
			args = append(args, "-c:a", "aac", "-b:a", "192k")
		}
		args = append(args, "-c:v", "libx264", "-crf", "18", "-preset", "fast")
	}

	if job.Metadata.StripAll {
		args = append(args, "-map_metadata", "-1")
	}
	args = append(args, job.OutputPath)
	return execFFmpeg(ctx, args, job.OutputPath)
}

func execFFmpeg(ctx context.Context, args []string, outPath string) (string, error) {
	cmd := exec.CommandContext(ctx, resolveFFmpeg(), args...)
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		msg := strings.TrimSpace(stderr.String())
		if msg == "" {
			msg = err.Error()
		}
		return "", fmt.Errorf("ffmpeg failed: %s", msg)
	}
	return outPath, nil
}
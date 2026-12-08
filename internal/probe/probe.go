package probe

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os/exec"
	"strconv"
	"strings"

	"turing/internal/toolpath"
)

type Info struct {
	Width       int     `json:"width"`
	Height      int     `json:"height"`
	DurationSec float64 `json:"durationSec"`
	HasAudio    bool    `json:"hasAudio"`
}

type ffprobeOutput struct {
	Streams []struct {
		CodecType string `json:"codec_type"`
		Width     int    `json:"width"`
		Height    int    `json:"height"`
	} `json:"streams"`
	Format struct {
		Duration string `json:"duration"`
	} `json:"format"`
}

func Inspect(ctx context.Context, path string) (Info, error) {
	if path == "" {
		return Info{}, errors.New("video path is required")
	}
	ffprobePath, err := toolpath.Resolve("ffprobe")
	if err != nil {
		return Info{}, err
	}
	cmd := exec.CommandContext(ctx,
		ffprobePath,
		"-v", "error",
		"-print_format", "json",
		"-show_streams",
		"-show_format",
		path,
	)
	var out, stderr bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &stderr

	if err := cmd.Run(); err != nil {
		message := strings.TrimSpace(stderr.String())
		if message == "" {
			return Info{}, fmt.Errorf("ffprobe failed: %w", err)
		}
		return Info{}, fmt.Errorf("ffprobe failed: %s: %w", message, err)
	}

	var raw ffprobeOutput
	if err := json.Unmarshal(out.Bytes(), &raw); err != nil {
		return Info{}, err
	}

	var info Info
	for _, s := range raw.Streams {
		switch s.CodecType {
		case "video":
			if info.Width == 0 && s.Width > 0 {
				info.Width = s.Width
				info.Height = s.Height
			}
		case "audio":
			info.HasAudio = true
		}
	}
	if raw.Format.Duration != "" {
		if d, err := strconv.ParseFloat(raw.Format.Duration, 64); err == nil {
			info.DurationSec = d
		}
	}
	return info, nil
}

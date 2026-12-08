package toneaudio

import (
	"fmt"
	"strings"
)

type Config struct {
	Brightness float64 `json:"brightness"`
	Contrast   float64 `json:"contrast"`
	Saturation float64 `json:"saturation"`
	Volume     float64 `json:"volume"`
	Mute       bool    `json:"mute"`
}

func (c Config) VideoFilter() string {
	contrast := c.Contrast
	if contrast == 0 {
		contrast = 1.0
	}
	saturation := c.Saturation
	if saturation == 0 {
		saturation = 1.0
	}
	if c.Brightness == 0 && contrast == 1.0 && saturation == 1.0 {
		return ""
	}
	return fmt.Sprintf(
		"eq=brightness=%.3f:contrast=%.3f:saturation=%.3f",
		c.Brightness, contrast, saturation,
	)
}

func (c Config) AudioFilter(extraPrefix string) (string, bool) {
	if c.Mute {
		return "", true
	}
	var parts []string
	if extraPrefix != "" {
		parts = append(parts, extraPrefix)
	}
	vol := c.Volume
	if vol == 0 {
		vol = 1.0
	}
	if vol != 1.0 {
		parts = append(parts, fmt.Sprintf("volume=%.3f", vol))
	}
	return strings.Join(parts, ","), false
}
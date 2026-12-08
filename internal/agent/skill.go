package agent

import "encoding/json"

type Skill struct {
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Schema      json.RawMessage `json:"schema"`
}

type Step struct {
	Skill string         `json:"skill"`
	Args  map[string]any `json:"args"`
}

func Catalog() []Skill {
	return []Skill{
		{
			Name:        "trim_and_cut",
			Description: "Trim start/end timestamps or splice out a middle time range.",
			Schema:      json.RawMessage(`{"type":"object","properties":{"startSec":{"type":"number"},"endSec":{"type":"number"},"cutStartSec":{"type":"number"},"cutEndSec":{"type":"number"}}}`),
		},
		{
			Name:        "watermark_or_crop",
			Description: "Remove a watermark (delogo or blur) or crop the frame to x, y, w, h.",
			Schema:      json.RawMessage(`{"type":"object","properties":{"mode":{"type":"string","enum":["none","delogo","blur"]},"cropEnabled":{"type":"boolean"},"x":{"type":"integer"},"y":{"type":"integer"},"w":{"type":"integer"},"h":{"type":"integer"}}}`),
		},
		{
			Name:        "denoise",
			Description: "Reduce video grain (none, light, medium, strong) and/or audio background hiss.",
			Schema:      json.RawMessage(`{"type":"object","properties":{"videoLevel":{"type":"string","enum":["none","light","medium","strong"]},"audioClean":{"type":"boolean"}}}`),
		},
		{
			Name:        "tone_and_audio",
			Description: "Adjust brightness, contrast, saturation, volume, or mute.",
			Schema:      json.RawMessage(`{"type":"object","properties":{"brightness":{"type":"number"},"contrast":{"type":"number"},"saturation":{"type":"number"},"volume":{"type":"number"},"mute":{"type":"boolean"}}}`),
		},
		{
			Name:        "strip_metadata",
			Description: "Strip container metadata and extra/log tracks.",
			Schema:      json.RawMessage(`{"type":"object","properties":{"stripAll":{"type":"boolean"}}}`),
		},
	}
}
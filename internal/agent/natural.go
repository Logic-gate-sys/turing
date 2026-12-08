package agent

import (
	"fmt"
	"math"
	"regexp"
	"strconv"
	"strings"

	"turing/internal/pipeline"
	"turing/internal/probe"
)

var (
	cutRangePattern     = regexp.MustCompile(`\b(?:remove|cut|delete|skip)\s+(?:the\s+)?(?:segment\s+)?from\s+([0-9]+(?:\.[0-9]+)?)\s*(?:seconds?|secs?|s)?\s+to\s+([0-9]+(?:\.[0-9]+)?)`)
	trimEndPattern      = regexp.MustCompile(`\b(?:trim|keep|end)\s+(?:the\s+video\s+)?(?:to|at|until)\s+([0-9]+(?:\.[0-9]+)?)\s*(?:seconds?|secs?|s)\b`)
	trimStartPattern    = regexp.MustCompile(`\b(?:start|trim\s+from|begin)\s+(?:the\s+video\s+)?(?:at|from)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:seconds?|secs?|s)\b`)
	ratioPattern        = regexp.MustCompile(`\b(9\s*:\s*16|16\s*:\s*9|1\s*:\s*1|square)\b`)
	numberPattern       = regexp.MustCompile(`([+-]?[0-9]+(?:\.[0-9]+)?)\s*(%|x)?`)
	relativeVerbPattern = regexp.MustCompile(`\b(increase|raise|boost|decrease|lower|reduce)\s+(?:the\s+)?$`)
	unsupportedPattern  = regexp.MustCompile(`\b(stabili[sz](?:e|ation)|transition(?:s)?|subtitle(?:s)?|caption(?:s)?|background removal|object removal|speed ramp|slow motion|reverse|keyframe(?:s|d)?|green screen|chroma key|intro|outro|title|text overlay|add text|music|soundtrack|voiceover)\b`)
)

// PlanPrompt translates a deliberately small, deterministic set of editing
// requests into the same skill steps used by the structured apply endpoint.
func PlanPrompt(base pipeline.Job, info probe.Info, prompt string) (PlanResult, error) {
	text := strings.ToLower(strings.TrimSpace(prompt))
	if text == "" {
		return PlanResult{}, fmt.Errorf("Describe an edit first.")
	}
	if unsupported := unsupportedPattern.FindString(text); unsupported != "" {
		return PlanResult{}, fmt.Errorf("I can't plan “%s” yet. Supported edits are trim/cut, crop, watermark blur/delogo, tone, audio, denoise, and metadata.", unsupported)
	}

	var steps []Step
	var descriptions []string
	addStep := func(skill string, args map[string]any, description string) {
		steps = append(steps, Step{Skill: skill, Args: args})
		if description != "" {
			descriptions = append(descriptions, description)
		}
	}

	if strings.Contains(text, "trim") || strings.Contains(text, "cut") || strings.Contains(text, "skip") || strings.Contains(text, "start at") || strings.Contains(text, "begin at") {
		args := map[string]any{}
		if match := cutRangePattern.FindStringSubmatch(text); match != nil {
			start, _ := strconv.ParseFloat(match[1], 64)
			end, _ := strconv.ParseFloat(match[2], 64)
			if end <= start {
				return PlanResult{}, fmt.Errorf("The cut end must be later than its start.")
			}
			args["cutStartSec"], args["cutEndSec"] = start, end
			descriptions = append(descriptions, fmt.Sprintf("cut %.2f–%.2f seconds", start, end))
		}
		if match := trimStartPattern.FindStringSubmatch(text); match != nil {
			start, _ := strconv.ParseFloat(match[1], 64)
			args["startSec"] = start
			descriptions = append(descriptions, fmt.Sprintf("start at %.2f seconds", start))
		}
		if match := trimEndPattern.FindStringSubmatch(text); match != nil {
			end, _ := strconv.ParseFloat(match[1], 64)
			args["endSec"] = end
			descriptions = append(descriptions, fmt.Sprintf("end at %.2f seconds", end))
		}
		if len(args) == 0 {
			return PlanResult{}, fmt.Errorf("Trim/cut is ambiguous. Try “trim to 12 seconds”, “start at 3 seconds”, or “cut from 5 to 8 seconds”.")
		}
		addStep("trim_and_cut", args, "")
	}

	if strings.Contains(text, "crop") {
		if strings.Contains(text, "watermark") {
			return PlanResult{}, fmt.Errorf("This editor's crop and watermark treatments share one frame region, so they can't be planned together. Apply them separately.")
		}
		match := ratioPattern.FindStringSubmatch(text)
		if match == nil {
			return PlanResult{}, fmt.Errorf("Crop needs a target aspect ratio. Try “crop to 9:16”, “crop to 16:9”, or “crop square”.")
		}
		if info.Width <= 0 || info.Height <= 0 {
			return PlanResult{}, fmt.Errorf("Load a video first so I can calculate a centered crop.")
		}
		ratio := 1.0
		ratioName := strings.ReplaceAll(match[1], " ", "")
		switch ratioName {
		case "9:16":
			ratio = 9.0 / 16.0
		case "16:9":
			ratio = 16.0 / 9.0
		case "1:1", "square":
			ratioName = "1:1"
		}
		w, h := info.Width, int(math.Round(float64(info.Width)/ratio))
		if h > info.Height {
			h = info.Height
			w = int(math.Round(float64(info.Height) * ratio))
		}
		w -= w % 2
		h -= h % 2
		x, y := (info.Width-w)/2, (info.Height-h)/2
		x -= x % 2
		y -= y % 2
		addStep("watermark_or_crop", map[string]any{
			"cropEnabled": true, "x": x, "y": y, "w": w, "h": h,
		}, "center crop to "+ratioName)
	}

	if strings.Contains(text, "watermark") {
		mode := ""
		if strings.Contains(text, "blur") {
			mode = "blur"
		} else if strings.Contains(text, "delogo") {
			mode = "delogo"
		}
		if mode == "" {
			return PlanResult{}, fmt.Errorf("Watermark removal needs a method. Try “blur the watermark” or “delogo the watermark”; position and size use the current Frame controls.")
		}
		addStep("watermark_or_crop", map[string]any{"mode": mode}, mode+" the watermark using the current Frame region")
	}

	if strings.Contains(text, "brightness") || strings.Contains(text, "contrast") || strings.Contains(text, "saturation") {
		args := map[string]any{}
		for _, field := range []string{"brightness", "contrast", "saturation"} {
			if !strings.Contains(text, field) {
				continue
			}
			if strings.Count(text, field) > 1 {
				return PlanResult{}, fmt.Errorf("I found more than one %s adjustment. Use one value per request.", field)
			}
			fieldRE := regexp.MustCompile(`\b` + field + `\b`)
			loc := fieldRE.FindStringIndex(text)
			valueText := text[loc[1]:]
			nextField := regexp.MustCompile(`\b(brightness|contrast|saturation)\b`).FindStringIndex(valueText)
			if nextField != nil {
				valueText = valueText[:nextField[0]]
			}
			valueMatch := numberPattern.FindStringSubmatch(valueText)
			if valueMatch == nil {
				return PlanResult{}, fmt.Errorf("%s needs a numeric value, for example “set brightness to 10%%” or “set contrast to 1.2”.", strings.Title(field))
			}
			value, _ := strconv.ParseFloat(valueMatch[1], 64)
			valueOffset := strings.Index(valueText, valueMatch[0])
			beforeValue := valueText[:valueOffset]
			relative := relativeVerbPattern.MatchString(text[:loc[0]]) && strings.Contains(beforeValue, "by")
			if valueMatch[2] == "%" {
				value /= 100
				if field != "brightness" && !relative {
					return PlanResult{}, fmt.Errorf("For %s, use a multiplier such as 1.2 instead of a percentage.", field)
				}
			}
			if relative {
				direction := 1.0
				if strings.Contains(text[:loc[0]], "decrease") || strings.Contains(text[:loc[0]], "lower") || strings.Contains(text[:loc[0]], "reduce") {
					direction = -1
				}
				current := base.ToneAudio.Contrast
				if field == "brightness" {
					current = base.ToneAudio.Brightness
				} else if field == "saturation" {
					current = base.ToneAudio.Saturation
				}
				if field != "brightness" && current == 0 {
					current = 1
				}
				if field == "brightness" {
					value = current + direction*math.Abs(value)
				} else {
					value = current + direction*math.Abs(value)*current
				}
			}
			if field == "brightness" && math.Abs(value) > 1 {
				return PlanResult{}, fmt.Errorf("Brightness uses a value from -1 to 1; use a percent such as 10%%.")
			}
			args[field] = value
			descriptions = append(descriptions, fmt.Sprintf("%s %.2f", field, value))
		}
		addStep("tone_and_audio", args, "")
	}

	if strings.Contains(text, "mute") || strings.Contains(text, "volume") {
		args := map[string]any{}
		if strings.Contains(text, "mute") {
			args["mute"] = !strings.Contains(text, "unmute")
			if args["mute"] == true {
				descriptions = append(descriptions, "mute audio")
			} else {
				descriptions = append(descriptions, "unmute audio")
			}
		}
		if strings.Contains(text, "volume") {
			if strings.Count(text, "volume") > 1 {
				return PlanResult{}, fmt.Errorf("I found more than one volume adjustment. Use one value per request.")
			}
			loc := strings.Index(text, "volume")
			match := numberPattern.FindStringSubmatch(text[loc+len("volume"):])
			if match == nil {
				return PlanResult{}, fmt.Errorf("Volume needs a value, for example “set volume to 50%%” or “set volume to 1.2x”.")
			}
			volume, _ := strconv.ParseFloat(match[1], 64)
			if match[2] == "%" {
				volume /= 100
			}
			volumeOffset := strings.Index(text[loc+len("volume"):], match[0])
			beforeValue := text[loc+len("volume") : loc+len("volume")+volumeOffset]
			if relativeVerbPattern.MatchString(text[:loc]) && strings.Contains(beforeValue, "by") {
				direction := 1.0
				if strings.Contains(text[:loc], "decrease") || strings.Contains(text[:loc], "lower") || strings.Contains(text[:loc], "reduce") {
					direction = -1
				}
				current := base.ToneAudio.Volume
				if current == 0 {
					current = 1
				}
				volume = current + direction*math.Abs(volume)*current
			}
			if volume < 0 || volume > 2.5 {
				return PlanResult{}, fmt.Errorf("Volume must be between 0 and 2.5×.")
			}
			args["volume"] = volume
			descriptions = append(descriptions, fmt.Sprintf("set volume to %.2f×", volume))
		}
		addStep("tone_and_audio", args, "")
	}

	if strings.Contains(text, "denoise") || strings.Contains(text, "noise reduction") || strings.Contains(text, "noise") || strings.Contains(text, "hiss") {
		audioRequested := strings.Contains(text, "audio") || strings.Contains(text, "hiss")
		videoRequested := strings.Contains(text, "video") || !audioRequested
		if audioRequested {
			addStep("denoise", map[string]any{"audioClean": true}, "")
			descriptions = append(descriptions, "reduce audio hiss")
		}
		if videoRequested {
			level := "light"
			for _, candidate := range []string{"strong", "medium", "light"} {
				if strings.Contains(text, candidate) {
					level = candidate
					break
				}
			}
			addStep("denoise", map[string]any{"videoLevel": level}, "")
			descriptions = append(descriptions, level+" video denoise")
		}
	}

	if strings.Contains(text, "metadata") || strings.Contains(text, "extra streams") {
		remove := strings.Contains(text, "strip") || strings.Contains(text, "remove")
		addStep("strip_metadata", map[string]any{"stripAll": remove}, map[bool]string{true: "strip metadata", false: "keep metadata"}[remove])
	}

	if len(steps) == 0 {
		return PlanResult{}, fmt.Errorf("I couldn't map that request to an edit yet. Try trim/cut, crop, watermark blur/delogo, tone, audio, denoise, or metadata.")
	}
	summary := "Plan: " + strings.Join(descriptions, "; ") + "."
	job, warnings, err := ValidateAndApply(base, info, steps)
	if err != nil {
		return PlanResult{}, err
	}
	if _, err := job.TrimCut.ResolveRanges(); err != nil {
		return PlanResult{}, err
	}
	return PlanResult{Steps: steps, PreviewJob: job, Warnings: warnings, Summary: summary}, nil
}

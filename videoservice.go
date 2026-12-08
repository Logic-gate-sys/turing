package main

import (
	"context"
	"fmt"

	"turing/internal/agent"
	"turing/internal/media"
	"turing/internal/pipeline"
	"turing/internal/probe"
)

type OpenResult struct {
	Path       string     `json:"path"`
	PreviewURL string     `json:"previewUrl"`
	Info       probe.Info `json:"info"`
}

type VideoService struct {
	media *media.Manager
}

func NewVideoService() *VideoService {
	return &VideoService{media: media.NewManager()}
}

func (v *VideoService) OpenVideo(ctx context.Context) (OpenResult, error) {
	path, err := v.media.OpenVideo()
	if err != nil || path == "" {
		return OpenResult{}, err
	}
	info, err := probe.Inspect(ctx, path)
	if err != nil {
		return OpenResult{}, fmt.Errorf("inspect opened video: %w", err)
	}
	return OpenResult{
		Path:       path,
		PreviewURL: v.media.PreviewURL(),
		Info:       info,
	}, nil
}

func (v *VideoService) PickOutputVideo(defaultName string) (string, error) {
	return v.media.SaveVideo(defaultName)
}

func (v *VideoService) RenderVideo(ctx context.Context, job pipeline.Job) (string, error) {
	return pipeline.Run(ctx, job)
}

func (v *VideoService) DownloadEditedVideo(exportedPath, customDestPath string) (string, error) {
	return media.DownloadFile(exportedPath, customDestPath)
}

func (v *VideoService) ListSkills() []agent.Skill {
	return agent.Catalog()
}

func (v *VideoService) ApplyAgentSteps(ctx context.Context, base pipeline.Job, steps []agent.Step) (agent.PlanResult, error) {
	var info probe.Info
	if base.InputPath != "" {
		info, _ = probe.Inspect(ctx, base.InputPath)
	}
	if len(steps) == 1 && steps[0].Skill == "natural_language" {
		prompt, ok := steps[0].Args["prompt"].(string)
		if !ok {
			return agent.PlanResult{}, fmt.Errorf("natural-language prompt must be text")
		}
		return agent.PlanPrompt(base, info, prompt)
	}
	job, warnings, err := agent.ValidateAndApply(base, info, steps)
	if err != nil {
		return agent.PlanResult{}, err
	}
	return agent.PlanResult{
		Steps:      steps,
		PreviewJob: job,
		Warnings:   warnings,
		Summary:    "Applied skill steps to workbench.",
	}, nil
}

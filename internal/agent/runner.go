package agent

import (
	"context"

	"turing/internal/pipeline"
	"turing/internal/probe"
)

type PlanRequest struct {
	Prompt     string       `json:"prompt"`
	CurrentJob pipeline.Job `json:"currentJob"`
	MediaInfo  probe.Info   `json:"mediaInfo"`
	Skills     []Skill      `json:"skills"`
}

type PlanResult struct {
	Steps      []Step       `json:"steps"`
	PreviewJob pipeline.Job `json:"previewJob"`
	Warnings   []string     `json:"warnings"`
	Summary    string       `json:"summary"`
}

type Planner interface {
	Plan(ctx context.Context, req PlanRequest) ([]Step, string, error)
}

func RunPlan(ctx context.Context, planner Planner, req PlanRequest) (PlanResult, error) {
	if len(req.Skills) == 0 {
		req.Skills = Catalog()
	}
	steps, summary, err := planner.Plan(ctx, req)
	if err != nil {
		return PlanResult{}, err
	}
	job, warnings, err := ValidateAndApply(req.CurrentJob, req.MediaInfo, steps)
	if err != nil {
		return PlanResult{}, err
	}
	return PlanResult{
		Steps:      steps,
		PreviewJob: job,
		Warnings:   warnings,
		Summary:    summary,
	}, nil
}
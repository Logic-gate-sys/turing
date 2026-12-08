package main

import (
	"context"
	"testing"

	"turing/internal/agent"
	"turing/internal/pipeline"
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

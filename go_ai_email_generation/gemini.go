package main

import (
	"context"
	"fmt"
	"strings"

	genai "github.com/google/generative-ai-go/genai"
	"google.golang.org/api/option"
)

type GeminiClient struct {
	client *genai.Client
	model  *genai.GenerativeModel
}

func NewGeminiClient(modelName, apiKey string) (*GeminiClient, error) {
	if apiKey == "" {
		return nil, fmt.Errorf("missing GEMINI_API_KEY")
	}

	ctx := context.Background()
	client, err := genai.NewClient(ctx, option.WithAPIKey(apiKey))
	if err != nil {
		return nil, fmt.Errorf("failed to init Gemini client: %w", err)
	}

	model := client.GenerativeModel(modelName)

	return &GeminiClient{
		client: client,
		model:  model,
	}, nil
}

func (g *GeminiClient) Generate(ctx context.Context, prompt string, options map[string]any) (string, error) {
	applyGeminiOptions(g.model, options)

	resp, err := g.model.GenerateContent(ctx, genai.Text(prompt))
	if err != nil {
		return "", fmt.Errorf("Gemini API error: %w", err)
	}

	var raw string
	if len(resp.Candidates) > 0 {
		for _, part := range resp.Candidates[0].Content.Parts {
			if text, ok := part.(genai.Text); ok {
				raw += string(text)
			}
		}
	}

	raw = cleanGeminiText(raw)
	if raw == "" {
		return "", fmt.Errorf("empty response from Gemini")
	}

	return raw, nil
}

func applyGeminiOptions(model *genai.GenerativeModel, options map[string]any) {
	if model == nil {
		return
	}

	config := &genai.GenerationConfig{}
	hasConfig := false

	if value, ok := asFloat32(options["temperature"]); ok {
		config.Temperature = &value
		hasConfig = true
	}
	if value, ok := asFloat32(options["topP"]); ok {
		config.TopP = &value
		hasConfig = true
	}
	if value, ok := asInt32(options["topK"]); ok {
		config.TopK = &value
		hasConfig = true
	}
	if value, ok := asInt32(options["maxOutputTokens"]); ok {
		config.MaxOutputTokens = &value
		hasConfig = true
	}
	if value, ok := asString(options["responseMimeType"]); ok {
		config.ResponseMIMEType = value
		hasConfig = true
	}
	if value, ok := asStringSlice(options["stopSequences"]); ok {
		config.StopSequences = value
		hasConfig = true
	}

	if hasConfig {
		model.GenerationConfig = *config
	} else {
		model.GenerationConfig = genai.GenerationConfig{}
	}

	if instruction, ok := asString(options["systemInstruction"]); ok && instruction != "" {
		model.SystemInstruction = &genai.Content{
			Parts: []genai.Part{genai.Text(instruction)},
		}
	} else {
		model.SystemInstruction = nil
	}
}

func cleanGeminiText(raw string) string {
	raw = strings.TrimSpace(raw)
	raw = strings.TrimPrefix(raw, "```json")
	raw = strings.TrimPrefix(raw, "```JSON")
	raw = strings.TrimPrefix(raw, "```")
	raw = strings.TrimSuffix(raw, "```")
	raw = strings.ReplaceAll(raw, "```", "")
	raw = strings.Trim(raw, "` \n\t")
	return raw
}

func asFloat32(value any) (float32, bool) {
	switch v := value.(type) {
	case float32:
		return v, true
	case float64:
		return float32(v), true
	case int:
		return float32(v), true
	case int32:
		return float32(v), true
	case int64:
		return float32(v), true
	default:
		return 0, false
	}
}

func asInt32(value any) (int32, bool) {
	switch v := value.(type) {
	case int:
		return int32(v), true
	case int32:
		return v, true
	case int64:
		return int32(v), true
	case float64:
		return int32(v), true
	case float32:
		return int32(v), true
	default:
		return 0, false
	}
}

func asString(value any) (string, bool) {
	v, ok := value.(string)
	return v, ok
}

func asStringSlice(value any) ([]string, bool) {
	switch v := value.(type) {
	case []string:
		return v, true
	case []any:
		out := make([]string, 0, len(v))
		for _, item := range v {
			text, ok := item.(string)
			if !ok {
				return nil, false
			}
			out = append(out, text)
		}
		return out, true
	default:
		return nil, false
	}
}

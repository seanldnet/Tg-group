package bots

import "testing"

func TestListAIProviders(t *testing.T) {
	providers:=ListAIProviders()
	if len(providers)!=5 { t.Fatalf("expected 5 supported providers, got %d",len(providers)) }
	seen:=map[string]bool{}
	for _,provider:=range providers {
		if provider.ID==""||provider.Name==""||provider.BaseURL=="" { t.Fatalf("provider metadata is incomplete: %#v",provider) }
		if seen[provider.ID] { t.Fatalf("duplicate provider ID %q",provider.ID) }
		seen[provider.ID]=true
	}
}

func TestAIProviderByID(t *testing.T) {
	if _,ok:=aiProviderByID("deepseek");!ok { t.Fatal("expected DeepSeek provider to be supported") }
	if _,ok:=aiProviderByID("unknown");ok { t.Fatal("unknown provider must not be accepted") }
}


func TestParseAIModels(t *testing.T) {
 models,err:=parseAIModels([]byte(`{"data":[{"id":"gpt-4.1"},{"id":"deepseek-chat"},{"id":"gpt-4.1"},{"id":" "}]}`))
 if err!=nil { t.Fatalf("parse models: %v",err) }
 if len(models)!=2 { t.Fatalf("expected two unique non-empty models, got %#v",models) }
 if models[0].ID!="gpt-4.1"||models[1].ID!="deepseek-chat" { t.Fatalf("unexpected model order: %#v",models) }
}

func TestParseAIModelsRejectsInvalidPayload(t *testing.T) {
 if _,err:=parseAIModels([]byte(`not-json`));err==nil { t.Fatal("expected invalid provider response to be rejected") }
}

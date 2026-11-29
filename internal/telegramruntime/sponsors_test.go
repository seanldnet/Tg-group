package telegramruntime

import "testing"

func TestBuildSponsorTelegramPayload(t *testing.T) {
	method,payload:=buildSponsorTelegramPayload(123,"Sponsored message","","","")
	if method!="sendMessage"||payload["chat_id"]!=int64(123)||payload["text"]!="Sponsored message" { t.Fatalf("unexpected text payload: method=%s payload=%#v",method,payload) }
	method,payload=buildSponsorTelegramPayload(-100123,"Sponsor caption","https://cdn.example.com/banner.png","Visit","https://example.com")
	if method!="sendPhoto"||payload["photo"]!="https://cdn.example.com/banner.png"||payload["caption"]!="Sponsor caption" { t.Fatalf("unexpected photo payload: method=%s payload=%#v",method,payload) }
	markup,ok:=payload["reply_markup"].(map[string]any);if !ok { t.Fatalf("expected inline keyboard, got %#v",payload["reply_markup"]) }
	keyboard,ok:=markup["inline_keyboard"].([][]map[string]string);if !ok||len(keyboard)!=1||len(keyboard[0])!=1 { t.Fatalf("unexpected inline keyboard: %#v",markup) }
	if keyboard[0][0]["text"]!="Visit"||keyboard[0][0]["url"]!="https://example.com" { t.Fatalf("unexpected sponsor button: %#v",keyboard[0][0]) }
}

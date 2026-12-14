package telegramruntime

import (
	"errors"
	"strings"
	"testing"
)

func TestSanitizeScheduledTaskErrorRedactsBotToken(t *testing.T){
	token:="123456:secret-token-material"
	got:=sanitizeScheduledTaskError(errors.New("request failed for https://api.telegram.org/bot"+token+"/sendMessage"),token)
	if strings.Contains(got.Error(),token){t.Fatalf("token leaked in sanitized error: %s",got)}
	if !strings.Contains(got.Error(),"[redacted]"){t.Fatalf("sanitized error does not contain redaction marker: %s",got)}
}

package bots

import "testing"

func TestNormalizeSponsorInput(t *testing.T) {
	input,err:=normalizeSponsorInput(SponsorInput{Name:"Sponsor",Content:"Sponsored content",TriggerOnJoin:true})
	if err!=nil{t.Fatalf("normalize valid sponsor: %v",err)}
	if input.CooldownMinutes!=60||input.IntervalMinutes!=1440||input.IdleMinutes!=60||input.Priority!=100{t.Fatalf("unexpected defaults: %#v",input)}
}

func TestNormalizeSponsorInputRejectsUnsafeOrIncompleteValues(t *testing.T) {
	tests:=[]struct{name string;input SponsorInput}{
		{name:"no trigger",input:SponsorInput{Name:"Sponsor",Content:"Text"}},
		{name:"button without URL",input:SponsorInput{Name:"Sponsor",Content:"Text",TriggerOnJoin:true,ButtonText:"Open"}},
		{name:"insecure media URL",input:SponsorInput{Name:"Sponsor",Content:"Text",TriggerOnJoin:true,MediaURL:"http://example.com/image.png"}},
		{name:"oversized photo caption",input:SponsorInput{Name:"Sponsor",Content:string(make([]rune,1025)),TriggerOnJoin:true,MediaURL:"https://cdn.example.com/image.png"}},
		{name:"schedule interval too short",input:SponsorInput{Name:"Sponsor",Content:"Text",TriggerSchedule:true,IntervalMinutes:1}},
		{name:"invalid idle threshold",input:SponsorInput{Name:"Sponsor",Content:"Text",TriggerOnIdle:true,IdleMinutes:1}},
	}
	for _,tt:=range tests{t.Run(tt.name,func(t *testing.T){if _,err:=normalizeSponsorInput(tt.input);err==nil{t.Fatal("expected invalid sponsor config to be rejected")}})}
}

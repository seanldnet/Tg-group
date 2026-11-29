package bots

import "testing"

func TestNormalizeBotTask(t *testing.T) {
	input,err:=normalizeBotTask(BotTaskInput{Name:"Daily notice",MessageText:"Hello",Enabled:true})
	if err!=nil{t.Fatalf("normalize valid task: %v",err)}
	if input.TaskType!="scheduled_message"||input.IntervalMinutes!=1440{t.Fatalf("unexpected defaults: %#v",input)}
}

func TestNormalizeBotTaskRejectsInvalidInput(t *testing.T) {
	tests:=[]BotTaskInput{
		{Name:"",MessageText:"Text",IntervalMinutes:60},
		{Name:"Task",MessageText:"",IntervalMinutes:60},
		{Name:"Task",MessageText:"Text",TaskType:"unknown",IntervalMinutes:60},
		{Name:"Task",MessageText:"Text",IntervalMinutes:4},
		{Name:"Task",MessageText:"Text",IntervalMinutes:43201},
	}
	for _,input:=range tests{if _,err:=normalizeBotTask(input);err==nil{t.Errorf("accepted invalid task: %#v",input)}}
}

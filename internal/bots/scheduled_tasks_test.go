package bots

import (
	"testing"
	"time"
)

func TestNextScheduledTaskOccurrenceDailyUsesTimezone(t *testing.T) {
	loc,err:=time.LoadLocation("Asia/Tokyo")
	if err!=nil{t.Fatal(err)}
	after:=time.Date(2026,time.December,14,10,0,0,0,loc)
	next,err:=NextScheduledTaskOccurrence(after,"Asia/Tokyo","09:30",nil)
	if err!=nil{t.Fatal(err)}
	want:=time.Date(2026,time.December,15,9,30,0,0,loc)
	if !next.Equal(want){t.Fatalf("next occurrence = %s, want %s",next.In(loc),want)}
}

func TestNextScheduledTaskOccurrenceWeeklyUsesISOWeekdays(t *testing.T) {
	loc,err:=time.LoadLocation("Asia/Tokyo")
	if err!=nil{t.Fatal(err)}
	after:=time.Date(2026,time.December,15,8,0,0,0,loc) // Tuesday
	next,err:=NextScheduledTaskOccurrence(after,"Asia/Tokyo","09:00",[]int{1,3})
	if err!=nil{t.Fatal(err)}
	want:=time.Date(2026,time.December,16,9,0,0,0,loc) // Wednesday
	if !next.Equal(want){t.Fatalf("next occurrence = %s, want %s",next.In(loc),want)}
}

func TestNextScheduledTaskOccurrenceSkipsNonexistentDSTWallTime(t *testing.T) {
	loc,err:=time.LoadLocation("America/New_York")
	if err!=nil{t.Fatal(err)}
	after:=time.Date(2026,time.March,8,1,0,0,0,loc)
	next,err:=NextScheduledTaskOccurrence(after,"America/New_York","02:30",nil)
	if err!=nil{t.Fatal(err)}
	want:=time.Date(2026,time.March,9,2,30,0,0,loc)
	if !next.Equal(want){t.Fatalf("next occurrence = %s, want %s",next.In(loc),want)}
}

func TestNormalizeScheduledTaskInputRequiresValidWeeklyDays(t *testing.T) {
	input:=ScheduledTaskInput{GroupID:"group",TaskType:"announcement",Title:"Daily reminder",Message:"hello",ScheduleType:"weekly",LocalTime:"09:00",Timezone:"Asia/Tokyo"}
	if _,_,_,err:=normalizeScheduledTaskInput(input);err==nil{t.Fatal("weekly task without weekdays must be rejected")}
	input.Weekdays=[]int{1,3,7}
	if _,_,_,err:=normalizeScheduledTaskInput(input);err!=nil{t.Fatalf("valid weekly task rejected: %v",err)}
}

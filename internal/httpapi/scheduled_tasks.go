package httpapi

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/seanldnet/tg-group/internal/bots"
)

func (h *Handler) listBotScheduledTasks(w http.ResponseWriter,r *http.Request){
	if !h.requireAuthStore(w){return}
	user,ok:=h.currentUser(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"Bot automation service is unavailable");return}
	items,err:=h.bots.ListScheduledTasks(r.Context(),user.TenantID,r.PathValue("botID"),r.URL.Query().Get("status"))
	if errors.Is(err,bots.ErrNotFound){writeError(w,http.StatusNotFound,"Bot not found");return}
	if err!=nil{h.logger.Error("list Bot scheduled tasks","error",err);writeError(w,http.StatusInternalServerError,"读取定时任务失败");return}
	writeJSON(w,http.StatusOK,map[string]any{"items":items})
}

func (h *Handler) createBotScheduledTask(w http.ResponseWriter,r *http.Request){
	if !h.requireAuthStore(w){return}
	user,ok:=h.currentUser(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"Bot automation service is unavailable");return}
	var input bots.ScheduledTaskInput
	if !decodeJSON(w,r,&input){return}
	item,err:=h.bots.CreateScheduledTask(r.Context(),user.TenantID,r.PathValue("botID"),user.ID,input)
	switch{
	case errors.Is(err,bots.ErrInvalidScheduledTask):writeError(w,http.StatusBadRequest,"定时任务内容、目标群组或时间计划无效")
	case errors.Is(err,bots.ErrNotFound):writeError(w,http.StatusNotFound,"Bot 或群组不存在/不可用")
	case err!=nil:h.logger.Error("create Bot scheduled task","error",err);writeError(w,http.StatusInternalServerError,"创建定时任务失败")
	default:writeJSON(w,http.StatusCreated,item)
	}
}

func (h *Handler) setBotScheduledTaskStatus(w http.ResponseWriter,r *http.Request){
	if !h.requireAuthStore(w){return}
	user,ok:=h.currentUser(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"Bot automation service is unavailable");return}
	var input struct{Status string `json:"status"`}
	if !decodeJSON(w,r,&input){return}
	err:=h.bots.SetScheduledTaskStatus(r.Context(),user.TenantID,r.PathValue("botID"),r.PathValue("taskID"),user.ID,input.Status)
	switch{
	case errors.Is(err,bots.ErrInvalidScheduledTask):writeError(w,http.StatusBadRequest,"任务状态无效")
	case errors.Is(err,bots.ErrScheduledTaskNotFound):writeError(w,http.StatusNotFound,"定时任务不存在或已结束")
	case errors.Is(err,bots.ErrScheduledTaskBusy):writeError(w,http.StatusConflict,"任务正在执行，请稍后重试")
	case err!=nil:h.logger.Error("update Bot scheduled task status","error",err);writeError(w,http.StatusInternalServerError,"更新任务状态失败")
	default:w.WriteHeader(http.StatusNoContent)
	}
}

func (h *Handler) deleteBotScheduledTask(w http.ResponseWriter,r *http.Request){
	if !h.requireAuthStore(w){return}
	user,ok:=h.currentUser(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"Bot automation service is unavailable");return}
	err:=h.bots.DeleteScheduledTask(r.Context(),user.TenantID,r.PathValue("botID"),r.PathValue("taskID"),user.ID)
	switch{
	case errors.Is(err,bots.ErrScheduledTaskNotFound):writeError(w,http.StatusNotFound,"定时任务不存在")
	case errors.Is(err,bots.ErrScheduledTaskBusy):writeError(w,http.StatusConflict,"任务正在执行，请稍后重试")
	case err!=nil:h.logger.Error("delete Bot scheduled task","error",err);writeError(w,http.StatusInternalServerError,"删除定时任务失败")
	default:w.WriteHeader(http.StatusNoContent)
	}
}

func (h *Handler) listBotScheduledTaskRuns(w http.ResponseWriter,r *http.Request){
	if !h.requireAuthStore(w){return}
	user,ok:=h.currentUser(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"Bot automation service is unavailable");return}
	limit,offset:=20,0
	if raw:=r.URL.Query().Get("limit");raw!=""{value,err:=strconv.Atoi(raw);if err!=nil||value<1||value>100{writeError(w,http.StatusBadRequest,"limit must be between 1 and 100");return};limit=value}
	if raw:=r.URL.Query().Get("offset");raw!=""{value,err:=strconv.Atoi(raw);if err!=nil||value<0{writeError(w,http.StatusBadRequest,"offset must be a non-negative integer");return};offset=value}
	items,total,err:=h.bots.ListScheduledTaskRuns(r.Context(),user.TenantID,r.PathValue("botID"),r.PathValue("taskID"),limit,offset)
	if err!=nil{h.logger.Error("list Bot scheduled task runs","error",err);writeError(w,http.StatusInternalServerError,"读取任务执行记录失败");return}
	writeJSON(w,http.StatusOK,map[string]any{"items":items,"total":total,"limit":limit,"offset":offset})
}

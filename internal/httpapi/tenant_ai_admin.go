package httpapi

import (
	"errors"
	"net/http"

	"github.com/seanldnet/tg-group/internal/bots"
)

func (h *Handler) requireTenantAdmin(w http.ResponseWriter,r *http.Request)(string,string,bool){
	if !h.requireAuthStore(w){return "","",false}
	user,ok:=h.currentUser(w,r);if !ok{return "","",false}
	if user.Role!="admin"&&user.Role!="owner"{writeError(w,http.StatusForbidden,"仅租户管理员可以管理 AI 服务配置");return "","",false}
	return user.TenantID,user.ID,true
}

func (h *Handler) getTenantAIConfig(w http.ResponseWriter,r *http.Request){
	tenantID,_,ok:=h.requireTenantAdmin(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"AI service is unavailable");return}
	config,err:=h.bots.GetTenantAIConfig(r.Context(),tenantID)
	if err!=nil{h.logger.Error("get tenant AI config","error",err);writeError(w,http.StatusInternalServerError,"读取 AI 配置失败");return}
	writeJSON(w,http.StatusOK,map[string]any{"config":config,"providers":bots.ListAIProviders()})
}

func (h *Handler) saveTenantAIConfig(w http.ResponseWriter,r *http.Request){
	tenantID,actorID,ok:=h.requireTenantAdmin(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"AI service is unavailable");return}
	var input bots.TenantAIConfigInput
	if !decodeJSON(w,r,&input){return}
	config,err:=h.bots.SaveTenantAIConfig(r.Context(),tenantID,actorID,input)
	switch{
	case errors.Is(err,bots.ErrInvalidAIConfig):writeError(w,http.StatusBadRequest,"AI 服务商、模型或密钥格式无效")
	case errors.Is(err,bots.ErrAIKeyRequired):writeError(w,http.StatusBadRequest,"首次配置或切换服务商时必须提供 API Key")
	case err!=nil:h.logger.Error("save tenant AI config","error",err);writeError(w,http.StatusInternalServerError,"保存 AI 配置失败")
	default:writeJSON(w,http.StatusOK,config)
	}
}

func (h *Handler) listTenantAIModels(w http.ResponseWriter,r *http.Request){
	tenantID,_,ok:=h.requireTenantAdmin(w,r);if !ok{return}
	if h.bots==nil{writeError(w,http.StatusServiceUnavailable,"AI service is unavailable");return}
	models,err:=h.bots.ListTenantAIModels(r.Context(),tenantID)
	switch{
	case errors.Is(err,bots.ErrAIConfigNotFound):writeError(w,http.StatusConflict,"请先保存服务商和 API Key，再读取模型列表")
	case err!=nil:h.logger.Error("list tenant AI models","error",err);writeError(w,http.StatusBadGateway,"读取服务商模型列表失败")
	default:writeJSON(w,http.StatusOK,map[string]any{"items":models})
	}
}

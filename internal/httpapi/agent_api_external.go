package httpapi

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/seanldnet/tg-group/internal/auth"
)

func (h *Handler) authenticateAgentAPIRequest(w http.ResponseWriter,r *http.Request,scope string)(auth.AgentAPIPrincipal,bool){
	if !h.requireAuthStore(w){return auth.AgentAPIPrincipal{},false}
	principal,err:=h.auth.AuthenticateAgentAPIKey(r.Context(),bearerToken(r),scope,r.Method,r.URL.Path)
	switch{
	case errors.Is(err,auth.ErrAgentAPIKeyUnauthorized):writeError(w,http.StatusUnauthorized,"invalid or inactive API key")
	case errors.Is(err,auth.ErrAgentAPIKeyScopeDenied):writeError(w,http.StatusForbidden,"API key scope does not permit this operation")
	case errors.Is(err,auth.ErrAgentAPIKeyRateLimited):writeError(w,http.StatusTooManyRequests,"API key request rate limit exceeded")
	case err!=nil:h.logger.Error("authenticate agent API request","error",err);writeError(w,http.StatusInternalServerError,"API authentication failed")
	default:return principal,true
	}
	return auth.AgentAPIPrincipal{},false
}

func (h *Handler) externalAgentAPIProfile(w http.ResponseWriter,r *http.Request){
	principal,ok:=h.authenticateAgentAPIRequest(w,r,"profile:read");if !ok{return}
	account,err:=h.auth.GetAgentAccount(r.Context(),principal.UserID)
	if err!=nil{h.logger.Error("load external agent API profile","error",err);writeError(w,http.StatusInternalServerError,"failed to load agent profile");return}
	writeJSON(w,http.StatusOK,map[string]any{
		"user_id":principal.UserID,
		"status":account.Status,
		"current_level":account.CurrentLevel,
		"parent_user_id":account.ParentUserID,
	})
}

func (h *Handler) externalAgentAPITeam(w http.ResponseWriter,r *http.Request){
	principal,ok:=h.authenticateAgentAPIRequest(w,r,"team:read");if !ok{return}
	limit,offset:=20,0
	if raw:=r.URL.Query().Get("limit");raw!=""{value,err:=strconv.Atoi(raw);if err!=nil||value<1||value>100{writeError(w,http.StatusBadRequest,"limit must be between 1 and 100");return};limit=value}
	if raw:=r.URL.Query().Get("offset");raw!=""{value,err:=strconv.Atoi(raw);if err!=nil||value<0{writeError(w,http.StatusBadRequest,"offset must be a non-negative integer");return};offset=value}
	items,total,err:=h.auth.ListAgentTeam(r.Context(),principal.UserID,r.URL.Query().Get("search"),limit,offset)
	if errors.Is(err,auth.ErrAgentTeamAccessDenied){writeError(w,http.StatusForbidden,"active agent profile required");return}
	if err!=nil{h.logger.Error("list external agent API team","error",err);writeError(w,http.StatusInternalServerError,"failed to list agent team");return}
	writeJSON(w,http.StatusOK,map[string]any{"items":items,"total":total,"limit":limit,"offset":offset})
}

func (h *Handler) listAgentAPIKeyUsage(w http.ResponseWriter,r *http.Request){
	if !h.requireAuthStore(w){return}
	user,ok:=h.currentUser(w,r);if !ok{return}
	limit,offset:=20,0
	if raw:=r.URL.Query().Get("limit");raw!=""{value,err:=strconv.Atoi(raw);if err!=nil||value<1||value>100{writeError(w,http.StatusBadRequest,"limit must be between 1 and 100");return};limit=value}
	if raw:=r.URL.Query().Get("offset");raw!=""{value,err:=strconv.Atoi(raw);if err!=nil||value<0{writeError(w,http.StatusBadRequest,"offset must be a non-negative integer");return};offset=value}
	items,total,err:=h.auth.ListAgentAPIKeyUsage(r.Context(),user.ID,r.PathValue("keyID"),limit,offset)
	if err!=nil{h.logger.Error("list agent API key usage","error",err);writeError(w,http.StatusInternalServerError,"读取 API 调用记录失败");return}
	writeJSON(w,http.StatusOK,map[string]any{"items":items,"total":total,"limit":limit,"offset":offset})
}

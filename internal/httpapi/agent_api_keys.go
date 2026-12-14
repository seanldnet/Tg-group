package httpapi

import (
	"errors"
	"net/http"
	"strings"

	"github.com/seanldnet/tg-group/internal/auth"
)

type createAgentAPIKeyRequest struct {
	Name string `json:"name"`
	Scopes []string `json:"scopes"`
}

func (h *Handler) listAgentAPIKeys(w http.ResponseWriter,r *http.Request) {
	if !h.requireAuthStore(w) { return }
	user,ok:=h.currentUser(w,r);if !ok{return}
	items,err:=h.auth.ListAgentAPIKeys(r.Context(),user.ID)
	if errors.Is(err,auth.ErrAgentAPIKeyAccessDenied){writeError(w,http.StatusForbidden,"仅有效代理账号可以管理 API 密钥");return}
	if err!=nil{h.logger.Error("list agent API keys","error",err);writeError(w,http.StatusInternalServerError,"读取 API 密钥失败");return}
	writeJSON(w,http.StatusOK,map[string]any{"items":items})
}

func (h *Handler) createAgentAPIKey(w http.ResponseWriter,r *http.Request) {
	if !h.requireAuthStore(w) { return }
	user,ok:=h.currentUser(w,r);if !ok{return}
	var input createAgentAPIKeyRequest
	if !decodeJSON(w,r,&input){return}
	created,err:=h.auth.CreateAgentAPIKey(r.Context(),user.ID,user.TenantID,strings.TrimSpace(input.Name),input.Scopes)
	switch {
	case errors.Is(err,auth.ErrAgentAPIKeyAccessDenied): writeError(w,http.StatusForbidden,"仅有效代理账号可以创建 API 密钥")
	case errors.Is(err,auth.ErrInvalidAgentAPIKeyInput): writeError(w,http.StatusBadRequest,"密钥名称或权限范围无效")
	case err!=nil: h.logger.Error("create agent API key","error",err);writeError(w,http.StatusInternalServerError,"创建 API 密钥失败")
	default: writeJSON(w,http.StatusCreated,created)
	}
}

func (h *Handler) revokeAgentAPIKey(w http.ResponseWriter,r *http.Request) {
	if !h.requireAuthStore(w) { return }
	user,ok:=h.currentUser(w,r);if !ok{return}
	err:=h.auth.RevokeAgentAPIKey(r.Context(),user.ID,user.TenantID,r.PathValue("keyID"))
	switch {
	case errors.Is(err,auth.ErrAgentAPIKeyNotFound): writeError(w,http.StatusNotFound,"API 密钥不存在或已撤销")
	case err!=nil: h.logger.Error("revoke agent API key","error",err);writeError(w,http.StatusInternalServerError,"撤销 API 密钥失败")
	default: w.WriteHeader(http.StatusNoContent)
	}
}

func (h *Handler) rotateAgentAPIKey(w http.ResponseWriter,r *http.Request) {
	if !h.requireAuthStore(w) { return }
	user,ok:=h.currentUser(w,r);if !ok{return}
	created,err:=h.auth.RotateAgentAPIKey(r.Context(),user.ID,user.TenantID,r.PathValue("keyID"))
	switch {
	case errors.Is(err,auth.ErrAgentAPIKeyNotFound): writeError(w,http.StatusNotFound,"API 密钥不存在或已撤销")
	case errors.Is(err,auth.ErrAgentAPIKeyAccessDenied): writeError(w,http.StatusForbidden,"仅有效代理账号可以轮换 API 密钥")
	case err!=nil: h.logger.Error("rotate agent API key","error",err);writeError(w,http.StatusInternalServerError,"轮换 API 密钥失败")
	default: writeJSON(w,http.StatusOK,created)
	}
}

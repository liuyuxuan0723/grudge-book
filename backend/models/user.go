package models

import "time"

type User struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	OpenID     string    `gorm:"uniqueIndex;not null" json:"openId"`   // 微信 openid
	SessionKey string    `gorm:"not null" json:"-"`                    // 微信 session_key，不返回给前端
	Nickname   string    `json:"nickname,omitempty"`                   // 昵称（可选）
	AvatarURL  string    `json:"avatarUrl,omitempty"`                  // 头像URL（可选）
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
}

// WeChatLoginRequest 微信登录请求
type WeChatLoginRequest struct {
	Code string `json:"code" binding:"required"` // 微信登录 code
}

// WeChatLoginResponse 微信登录响应
type WeChatLoginResponse struct {
	Token  string `json:"token"`           // JWT token
	OpenID string `json:"openId"`          // 用户 openid
	IsNew  bool   `json:"isNew,omitempty"` // 是否新用户
}

// UpdateUserInfoRequest 更新用户信息请求
type UpdateUserInfoRequest struct {
	Nickname  string `json:"nickname"`
	AvatarURL string `json:"avatarUrl"`
}

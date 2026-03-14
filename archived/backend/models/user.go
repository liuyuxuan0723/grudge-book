package models

import "time"

type User struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	OpenID    string    `gorm:"uniqueIndex;not null" json:"openId"` // 微信 openid
	Nickname  string    `json:"nickname,omitempty"`                 // 昵称（可选）
	AvatarURL string    `json:"avatarUrl,omitempty"`                // 头像URL（可选）
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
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

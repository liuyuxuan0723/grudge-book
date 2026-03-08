package models

import "time"

type Subscription struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    string    `gorm:"index;not null" json:"userId"`        // 当前用户ID
	TargetID  string    `gorm:"not null" json:"targetId"`            // 订阅目标用户ID
	Name      string    `gorm:"not null" json:"name"`                // 订阅本子名称
	Avatar    string    `json:"avatar,omitempty"`                    // 头像URL
	CreatedAt time.Time `json:"createdAt"`
}

type CreateSubscriptionRequest struct {
	TargetID string `json:"targetId" binding:"required"`
	Name     string `json:"name" binding:"required"`
	Avatar   string `json:"avatar"`
}

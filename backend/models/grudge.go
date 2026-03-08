package models

import (
	"time"
)

type Grudge struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	GrudgeID  string    `gorm:"uniqueIndex;not null" json:"grudgeId"` // 前端生成的唯一ID
	Date      string    `gorm:"index;not null" json:"date"`           // ISO date string
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
	Target    string    `gorm:"not null" json:"target"`      // 谁/什么导致的
	Mood      int       `gorm:"not null" json:"mood"`        // 1-5 心情等级
	Content   string    `gorm:"type:text" json:"content"`    // 描述文本
	ImageURL  string    `json:"imageUrl,omitempty"`          // 图片路径
	AudioPath string    `json:"audioPath,omitempty"`         // 音频路径
	UserID    string    `gorm:"index" json:"userId"`         // 用户ID（后续支持多用户）
}

type CreateGrudgeRequest struct {
	GrudgeID  string `json:"grudgeId" binding:"required"`
	Date      string `json:"date" binding:"required"`
	Target    string `json:"target" binding:"required"`
	Mood      int    `json:"mood" binding:"required,min=1,max=5"`
	Content   string `json:"content"`
	ImageURL  string `json:"imageUrl"`
	AudioPath string `json:"audioPath"`
}

type UpdateGrudgeRequest struct {
	Target    string `json:"target"`
	Mood      int    `json:"mood" binding:"omitempty,min=1,max=5"`
	Content   string `json:"content"`
	ImageURL  string `json:"imageUrl"`
	AudioPath string `json:"audioPath"`
}

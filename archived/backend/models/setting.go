package models

import "time"

type AppSetting struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    string    `gorm:"uniqueIndex;not null" json:"userId"` // 用户ID
	AppName   string    `gorm:"not null" json:"appName"`            // 自定义应用名称
	UpdatedAt time.Time `json:"updatedAt"`
}

type UpdateAppNameRequest struct {
	AppName string `json:"appName" binding:"required"`
}

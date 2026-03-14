package models

import "time"

type Notification struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    string    `gorm:"index;not null" json:"userId"`  // 接收通知的用户 openID
	Type      string    `gorm:"not null" json:"type"`          // 通知类型：new_subscription
	Title     string    `gorm:"not null" json:"title"`
	Content   string    `json:"content"`
	IsRead    bool      `gorm:"default:false" json:"isRead"`
	CreatedAt time.Time `json:"createdAt"`
}

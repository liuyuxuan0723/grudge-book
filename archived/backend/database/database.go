package database

import (
	"grudge-book/models"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

var DB *gorm.DB

func Init(dbPath string) error {
	var err error
	DB, err = gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
	if err != nil {
		return err
	}

	// 自动迁移数据库表结构
	return DB.AutoMigrate(
		&models.User{},
		&models.Grudge{},
		&models.Subscription{},
		&models.AppSetting{},
		&models.Notification{},
	)
}

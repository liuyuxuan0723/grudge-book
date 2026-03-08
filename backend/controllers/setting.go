package controllers

import (
	"grudge-book/database"
	"grudge-book/middleware"
	"grudge-book/models"
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// GetAppName 获取应用名称
func GetAppName(c *gin.Context) {
	userID := middleware.GetUserID(c)
	var setting models.AppSetting

	err := database.DB.Where("user_id = ?", userID).First(&setting).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			// 返回默认名称
			c.JSON(http.StatusOK, gin.H{"appName": "记仇本"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch app name"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"appName": setting.AppName})
}

// UpdateAppName 更新应用名称
func UpdateAppName(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req models.UpdateAppNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var setting models.AppSetting
	err := database.DB.Where("user_id = ?", userID).First(&setting).Error

	if err == gorm.ErrRecordNotFound {
		// 创建新记录
		setting = models.AppSetting{
			UserID:  userID,
			AppName: req.AppName,
		}
		if err := database.DB.Create(&setting).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create app name"})
			return
		}
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch app name"})
		return
	} else {
		// 更新现有记录
		setting.AppName = req.AppName
		if err := database.DB.Save(&setting).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update app name"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"appName": setting.AppName})
}

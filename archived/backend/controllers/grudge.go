package controllers

import (
	"grudge-book/database"
	"grudge-book/middleware"
	"grudge-book/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// GetGrudges 获取所有记仇记录
func GetGrudges(c *gin.Context) {
	userID := middleware.GetUserID(c)
	var grudges []models.Grudge

	// 获取当前用户的所有记录
	if err := database.DB.Where("user_id = ?", userID).Order("date DESC, created_at DESC").Find(&grudges).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch grudges"})
		return
	}

	c.JSON(http.StatusOK, grudges)
}

// GetGrudgeByID 根据前端ID获取单条记录
func GetGrudgeByID(c *gin.Context) {
	userID := middleware.GetUserID(c)
	grudgeID := c.Param("id")

	var grudge models.Grudge
	if err := database.DB.Where("grudge_id = ? AND user_id = ?", grudgeID, userID).First(&grudge).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Grudge not found"})
		return
	}

	c.JSON(http.StatusOK, grudge)
}

// CreateGrudge 创建新记录
func CreateGrudge(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req models.CreateGrudgeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	grudge := models.Grudge{
		GrudgeID:  req.GrudgeID,
		Date:      req.Date,
		Target:    req.Target,
		Mood:      req.Mood,
		Content:   req.Content,
		ImageURL:  req.ImageURL,
		AudioPath: req.AudioPath,
		UserID:    userID,
	}

	if err := database.DB.Create(&grudge).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create grudge"})
		return
	}

	c.JSON(http.StatusCreated, grudge)
}

// UpdateGrudge 更新记录
func UpdateGrudge(c *gin.Context) {
	userID := middleware.GetUserID(c)
	grudgeID := c.Param("id")

	var grudge models.Grudge
	if err := database.DB.Where("grudge_id = ? AND user_id = ?", grudgeID, userID).First(&grudge).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Grudge not found"})
		return
	}

	var req models.UpdateGrudgeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 更新字段
	if req.Target != "" {
		grudge.Target = req.Target
	}
	if req.Mood > 0 {
		grudge.Mood = req.Mood
	}
	grudge.Content = req.Content
	grudge.ImageURL = req.ImageURL
	grudge.AudioPath = req.AudioPath

	if err := database.DB.Save(&grudge).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update grudge"})
		return
	}

	c.JSON(http.StatusOK, grudge)
}

// DeleteGrudge 删除记录
func DeleteGrudge(c *gin.Context) {
	userID := middleware.GetUserID(c)
	grudgeID := c.Param("id")

	result := database.DB.Where("grudge_id = ? AND user_id = ?", grudgeID, userID).Delete(&models.Grudge{})
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete grudge"})
		return
	}

	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Grudge not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Grudge deleted successfully"})
}

// GetPublicGrudges 获取指定用户的公开记仇记录（用于订阅查看）
func GetPublicGrudges(c *gin.Context) {
	targetUserID := c.Param("userId")

	var grudges []models.Grudge
	if err := database.DB.Where("user_id = ?", targetUserID).Order("date DESC, created_at DESC").Find(&grudges).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch grudges"})
		return
	}

	c.JSON(http.StatusOK, grudges)
}

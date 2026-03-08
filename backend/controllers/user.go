package controllers

import (
	"grudge-book/config"
	"grudge-book/database"
	"grudge-book/middleware"
	"grudge-book/models"
	"grudge-book/utils"
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// WeChatLogin 微信登录
func WeChatLogin(c *gin.Context, cfg *config.Config) {
	var req models.WeChatLoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 调用微信接口换取 openid 和 session_key
	session, err := utils.Code2Session(cfg.WeChatAppID, cfg.WeChatAppSecret, req.Code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "WeChat login failed: " + err.Error()})
		return
	}

	// 查找或创建用户
	var user models.User
	isNew := false
	err = database.DB.Where("open_id = ?", session.OpenID).First(&user).Error

	if err == gorm.ErrRecordNotFound {
		// 新用户，创建记录
		user = models.User{
			OpenID:     session.OpenID,
			SessionKey: session.SessionKey,
		}
		if err := database.DB.Create(&user).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
			return
		}
		isNew = true
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	} else {
		// 更新 session_key
		user.SessionKey = session.SessionKey
		database.DB.Save(&user)
	}

	// 生成 JWT token
	token, err := utils.GenerateJWT(session.OpenID, cfg.JWTSecret)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, models.WeChatLoginResponse{
		Token:  token,
		OpenID: session.OpenID,
		IsNew:  isNew,
	})
}

// GetUserInfo 获取当前用户信息
func GetUserInfo(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	var user models.User
	if err := database.DB.Where("open_id = ?", userID).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, user)
}

// UpdateUserInfo 更新用户信息
func UpdateUserInfo(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	var req models.UpdateUserInfoRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var user models.User
	if err := database.DB.Where("open_id = ?", userID).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	// 更新字段
	if req.Nickname != "" {
		user.Nickname = req.Nickname
	}
	if req.AvatarURL != "" {
		user.AvatarURL = req.AvatarURL
	}

	if err := database.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user info"})
		return
	}

	c.JSON(http.StatusOK, user)
}

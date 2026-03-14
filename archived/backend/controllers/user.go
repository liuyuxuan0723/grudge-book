package controllers

import (
	"grudge-book/config"
	"grudge-book/database"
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

	// 调用微信接口换取 openid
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
		user = models.User{
			OpenID: session.OpenID,
		}
		if err := database.DB.Create(&user).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
			return
		}
		isNew = true
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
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

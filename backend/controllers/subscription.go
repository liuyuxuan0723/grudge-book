package controllers

import (
	"grudge-book/config"
	"grudge-book/database"
	"grudge-book/middleware"
	"grudge-book/models"
	"grudge-book/utils"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// GetSubscriptions 获取订阅列表
func GetSubscriptions(c *gin.Context) {
	userID := middleware.GetUserID(c)
	var subscriptions []models.Subscription

	// 获取当前用户的所有订阅
	if err := database.DB.Where("user_id = ?", userID).Order("created_at DESC").Find(&subscriptions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch subscriptions"})
		return
	}

	c.JSON(http.StatusOK, subscriptions)
}

// CreateSubscription 添加订阅
func CreateSubscription(c *gin.Context, cfg *config.Config) {
	userID := middleware.GetUserID(c)

	var req models.CreateSubscriptionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 检查订阅数量限制（最多5个）
	var count int64
	database.DB.Model(&models.Subscription{}).Where("user_id = ?", userID).Count(&count)
	if count >= 5 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Maximum 5 subscriptions allowed"})
		return
	}

	// 检查目标用户是否存在
	var targetUser models.User
	if err := database.DB.Where("open_id = ?", req.TargetID).First(&targetUser).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Target user not found"})
		return
	}

	subscription := models.Subscription{
		UserID:   userID,
		TargetID: req.TargetID,
		Name:     req.Name,
		Avatar:   req.Avatar,
	}

	if err := database.DB.Create(&subscription).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create subscription"})
		return
	}

	// 发送订阅通知给目标用户（异步，不影响接口响应）
	go func() {
		// 获取当前用户信息
		var currentUser models.User
		if err := database.DB.Where("open_id = ?", userID).First(&currentUser).Error; err != nil {
			log.Printf("Failed to get current user for notification: %v", err)
			return
		}

		subscriberName := currentUser.Nickname
		if subscriberName == "" {
			subscriberName = "匿名用户"
		}

		// 发送通知
		if err := utils.SendNewSubscriptionNotice(
			cfg.WeChatAppID,
			cfg.WeChatAppSecret,
			cfg.WeChatTmplNewSub,
			req.TargetID, // 发送给被订阅的用户
			subscriberName,
		); err != nil {
			log.Printf("Failed to send subscription notice: %v", err)
		} else {
			log.Printf("Subscription notice sent to %s", req.TargetID)
		}
	}()

	c.JSON(http.StatusCreated, subscription)
}

// GetSubscriptionFeed 获取已订阅用户的最新记仇动态
func GetSubscriptionFeed(c *gin.Context) {
	userID := middleware.GetUserID(c)

	// 先取出当前用户订阅的所有目标用户 ID
	var subscriptions []models.Subscription
	if err := database.DB.Where("user_id = ?", userID).Find(&subscriptions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch subscriptions"})
		return
	}

	if len(subscriptions) == 0 {
		c.JSON(http.StatusOK, []models.FeedItem{})
		return
	}

	targetIDs := make([]string, 0, len(subscriptions))
	subNameByID := make(map[string]string, len(subscriptions))
	for _, s := range subscriptions {
		targetIDs = append(targetIDs, s.TargetID)
		subNameByID[s.TargetID] = s.Name
	}

	// 查最近 30 条记仇，跨所有订阅目标
	var grudges []models.Grudge
	if err := database.DB.
		Where("user_id IN ?", targetIDs).
		Order("created_at DESC").
		Limit(30).
		Find(&grudges).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch feed"})
		return
	}

	// 组装带发布者名称的 feed
	feed := make([]models.FeedItem, 0, len(grudges))
	for _, g := range grudges {
		feed = append(feed, models.FeedItem{
			Grudge:        g,
			PublisherName: subNameByID[g.UserID],
		})
	}

	c.JSON(http.StatusOK, feed)
}

// DeleteSubscription 取消订阅
func DeleteSubscription(c *gin.Context) {
	userID := middleware.GetUserID(c)
	idStr := c.Param("id")

	// 尝试解析 ID，提供更友好的错误信息
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil {
		log.Printf("Invalid subscription ID format: %s, error: %v", idStr, err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error":  "Invalid subscription ID",
			"detail": "ID must be a numeric value",
		})
		return
	}

	// 先查找订阅是否存在
	var subscription models.Subscription
	if err := database.DB.Where("id = ? AND user_id = ?", id, userID).First(&subscription).Error; err != nil {
		log.Printf("Subscription not found: id=%d, userID=%s", id, userID)
		c.JSON(http.StatusNotFound, gin.H{"error": "Subscription not found"})
		return
	}

	// 删除订阅
	if err := database.DB.Delete(&subscription).Error; err != nil {
		log.Printf("Failed to delete subscription: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete subscription"})
		return
	}

	log.Printf("Subscription deleted successfully: id=%d, userID=%s", id, userID)
	c.JSON(http.StatusOK, gin.H{"message": "Subscription deleted successfully"})
}

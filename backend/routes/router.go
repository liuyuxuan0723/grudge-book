package routes

import (
	"grudge-book/config"
	"grudge-book/controllers"
	"grudge-book/middleware"

	"github.com/gin-gonic/gin"
)

func SetupRouter(cfg *config.Config) *gin.Engine {
	r := gin.Default()

	// CORS 中间件
	r.Use(corsMiddleware(cfg.CORSOrigins))

	// API v1 路由组
	v1 := r.Group("/api/v1")
	{
		// 健康检查（无需认证）
		v1.GET("/health", func(c *gin.Context) {
			c.JSON(200, gin.H{"status": "ok"})
		})

		// 微信登录（无需认证）
		v1.POST("/auth/wechat", func(c *gin.Context) {
			controllers.WeChatLogin(c, cfg)
		})

		// 需要认证的路由
		authorized := v1.Group("")
		authorized.Use(middleware.AuthMiddleware(cfg.JWTSecret))
		{
			// 用户相关
			authorized.GET("/user/info", controllers.GetUserInfo)
			authorized.PUT("/user/info", controllers.UpdateUserInfo)

			// 记仇记录相关
			grudges := authorized.Group("/grudges")
			{
				grudges.GET("", controllers.GetGrudges)              // 获取所有记录
				grudges.POST("", controllers.CreateGrudge)          // 创建记录
				grudges.GET("/:id", controllers.GetGrudgeByID)       // 获取单条记录
				grudges.PUT("/:id", controllers.UpdateGrudge)        // 更新记录
				grudges.DELETE("/:id", controllers.DeleteGrudge)     // 删除记录
				grudges.GET("/user/:userId", controllers.GetPublicGrudges) // 获取指定用户的公开记录
			}

			// 订阅相关
			subscriptions := authorized.Group("/subscriptions")
			{
				subscriptions.GET("", controllers.GetSubscriptions)          // 获取订阅列表
				subscriptions.GET("/feed", controllers.GetSubscriptionFeed)  // 订阅动态 feed
				subscriptions.POST("", func(c *gin.Context) {                // 添加订阅
					controllers.CreateSubscription(c, cfg)
				})
				subscriptions.DELETE("/:id", controllers.DeleteSubscription) // 取消订阅
			}

			// 设置相关
			settings := authorized.Group("/settings")
			{
				settings.GET("/appname", controllers.GetAppName)    // 获取应用名称
				settings.PUT("/appname", controllers.UpdateAppName) // 更新应用名称
			}
		}
	}

	return r
}

func corsMiddleware(origins string) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", origins)
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
}

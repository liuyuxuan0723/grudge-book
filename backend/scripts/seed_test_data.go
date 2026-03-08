package main

import (
	"fmt"
	"log"
	"time"

	"grudge-book/config"
	"grudge-book/database"
	"grudge-book/models"

	"github.com/joho/godotenv"
)

// 测试用户数据
var testUsers = []models.User{
	{
		OpenID:     "test_user_laowang",
		SessionKey: "test_session_1",
		Nickname:   "隔壁老王",
		AvatarURL:  "",
	},
	{
		OpenID:     "test_user_cat",
		SessionKey: "test_session_2",
		Nickname:   "猫主子",
		AvatarURL:  "",
	},
	{
		OpenID:     "test_user_worker",
		SessionKey: "test_session_3",
		Nickname:   "打工人",
		AvatarURL:  "",
	},
}

// 测试记仇数据
var testGrudges = map[string][]models.Grudge{
	"test_user_laowang": {
		{
			GrudgeID:  "laowang_001",
			Date:      "2024-01-15",
			Target:    "邻居小李",
			Mood:      3,
			Content:   "借了我的锤子三个月还不还！",
			UserID:    "test_user_laowang",
		},
		{
			GrudgeID:  "laowang_002",
			Date:      "2024-02-10",
			Target:    "物业公司",
			Mood:      4,
			Content:   "电梯坏了一周不修，每天爬楼梯累死了",
			UserID:    "test_user_laowang",
		},
		{
			GrudgeID:  "laowang_003",
			Date:      "2024-03-05",
			Target:    "楼上住户",
			Mood:      5,
			Content:   "半夜两点还在跳绳，吵得睡不着！这仇我记一辈子！",
			UserID:    "test_user_laowang",
		},
	},
	"test_user_cat": {
		{
			GrudgeID:  "cat_001",
			Date:      "2024-01-20",
			Target:    "铲屎官",
			Mood:      2,
			Content:   "今天晚给我喂饭5分钟，不可原谅",
			UserID:    "test_user_cat",
		},
		{
			GrudgeID:  "cat_002",
			Date:      "2024-02-14",
			Target:    "隔壁的狗",
			Mood:      4,
			Content:   "朝我叫了三声，简直无礼至极！",
			UserID:    "test_user_cat",
		},
		{
			GrudgeID:  "cat_003",
			Date:      "2024-03-01",
			Target:    "兽医",
			Mood:      5,
			Content:   "给我打针！还剪了指甲！这辈子都不会原谅你！",
			UserID:    "test_user_cat",
		},
		{
			GrudgeID:  "cat_004",
			Date:      "2024-03-08",
			Target:    "快递小哥",
			Mood:      1,
			Content:   "按门铃把本喵吓了一跳",
			UserID:    "test_user_cat",
		},
	},
	"test_user_worker": {
		{
			GrudgeID:  "worker_001",
			Date:      "2024-01-10",
			Target:    "产品经理",
			Mood:      3,
			Content:   "需求又改了，说好的今天上线呢？",
			UserID:    "test_user_worker",
		},
		{
			GrudgeID:  "worker_002",
			Date:      "2024-02-05",
			Target:    "前端同事",
			Mood:      2,
			Content:   "说好的组件封装呢？又要我重新写一遍",
			UserID:    "test_user_worker",
		},
		{
			GrudgeID:  "worker_003",
			Date:      "2024-02-20",
			Target:    "测试",
			Mood:      4,
			Content:   "上线前一小时提bug，这是故意的吧！",
			UserID:    "test_user_worker",
		},
		{
			GrudgeID:  "worker_004",
			Date:      "2024-03-07",
			Target:    "老板",
			Mood:      5,
			Content:   "周末加班改需求，还说是小改动。这公司我早晚要走！",
			UserID:    "test_user_worker",
		},
		{
			GrudgeID:  "worker_005",
			Date:      "2024-03-08",
			Target:    "咖啡机",
			Mood:      1,
			Content:   "又坏了，下午没咖啡喝",
			UserID:    "test_user_worker",
		},
	},
}

func main() {
	// 加载环境变量
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: .env file not found")
	}

	// 加载配置
	cfg := config.Load()

	// 初始化数据库
	if err := database.Init(cfg.DBPath); err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}

	fmt.Println("🌱 开始添加测试数据...")

	// 添加测试用户
	for _, user := range testUsers {
		// 检查用户是否已存在
		var existingUser models.User
		err := database.DB.Where("open_id = ?", user.OpenID).First(&existingUser).Error
		if err == nil {
			fmt.Printf("✓ 用户 %s 已存在，跳过\n", user.Nickname)
			continue
		}

		if err := database.DB.Create(&user).Error; err != nil {
			log.Printf("❌ 创建用户 %s 失败: %v\n", user.Nickname, err)
			continue
		}
		fmt.Printf("✓ 创建用户: %s (openId: %s)\n", user.Nickname, user.OpenID)
	}

	// 添加测试记仇记录
	for userID, grudges := range testGrudges {
		for _, grudge := range grudges {
			// 检查记录是否已存在
			var existingGrudge models.Grudge
			err := database.DB.Where("grudge_id = ?", grudge.GrudgeID).First(&existingGrudge).Error
			if err == nil {
				continue
			}

			// 设置创建时间
			grudge.CreatedAt = time.Now()
			grudge.UpdatedAt = time.Now()

			if err := database.DB.Create(&grudge).Error; err != nil {
				log.Printf("❌ 创建记录失败: %v\n", err)
				continue
			}
		}
		fmt.Printf("✓ 为用户 %s 创建了 %d 条记录\n", userID, len(grudges))
	}

	// 打印订阅信息
	fmt.Println("\n📚 测试数据创建完成！")
	fmt.Println("\n订阅链接（用于测试）:")
	fmt.Println("  • 隔壁老王: test_user_laowang")
	fmt.Println("  • 猫主子:   test_user_cat")
	fmt.Println("  • 打工人:   test_user_worker")
	fmt.Println("\n你可以在小程序中添加订阅，使用上面的 ID 作为 targetId")
}

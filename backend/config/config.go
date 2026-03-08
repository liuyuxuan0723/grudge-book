package config

import "os"

type Config struct {
	ServerHost              string
	ServerPort              string
	DBPath                  string
	JWTSecret               string
	CORSOrigins             string
	WeChatAppID             string
	WeChatAppSecret         string
	WeChatTmplNewSub        string
	WeChatTmplContentUpdate string
}

func Load() *Config {
	return &Config{
		ServerHost:              getEnv("SERVER_HOST", "0.0.0.0"),
		ServerPort:              getEnv("SERVER_PORT", "8080"),
		DBPath:                  getEnv("DB_PATH", "./grudge_book.db"),
		JWTSecret:               getEnv("JWT_SECRET", "default-secret-key"),
		CORSOrigins:             getEnv("CORS_ORIGINS", "*"),
		WeChatAppID:             getEnv("WECHAT_APP_ID", ""),
		WeChatAppSecret:         getEnv("WECHAT_APP_SECRET", ""),
		WeChatTmplNewSub:        getEnv("WECHAT_TMPL_NEW_SUBSCRIPTION", ""),
		WeChatTmplContentUpdate: getEnv("WECHAT_TMPL_CONTENT_UPDATE", ""),
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

package utils

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// WeChatAccessTokenResponse 微信 access_token 响应
type WeChatAccessTokenResponse struct {
	AccessToken string `json:"access_token"`
	ExpiresIn   int    `json:"expires_in"`
	ErrCode     int    `json:"errcode"`
	ErrMsg      string `json:"errmsg"`
}

// SubscribeMessageData 订阅消息数据
type SubscribeMessageData struct {
	Value string `json:"value"`
}

// SubscribeMessageRequest 订阅消息请求
type SubscribeMessageRequest struct {
	ToUser     string                          `json:"touser"`      // 接收者 openid
	TemplateID string                          `json:"template_id"` // 模板ID
	Page       string                          `json:"page"`        // 点击跳转的页面
	Data       map[string]SubscribeMessageData `json:"data"`        // 模板数据
}

// SubscribeMessageResponse 订阅消息响应
type SubscribeMessageResponse struct {
	ErrCode int    `json:"errcode"`
	ErrMsg  string `json:"errmsg"`
}

// GetAccessToken 获取微信 access_token
func GetAccessToken(appID, appSecret string) (string, error) {
	url := fmt.Sprintf(
		"https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=%s&secret=%s",
		appID, appSecret,
	)

	resp, err := http.Get(url)
	if err != nil {
		return "", fmt.Errorf("failed to get access token: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", fmt.Errorf("failed to read response: %w", err)
	}

	var result WeChatAccessTokenResponse
	if err := json.Unmarshal(body, &result); err != nil {
		return "", fmt.Errorf("failed to parse response: %w", err)
	}

	if result.ErrCode != 0 {
		return "", fmt.Errorf("WeChat API error: %d - %s", result.ErrCode, result.ErrMsg)
	}

	return result.AccessToken, nil
}

// SendSubscribeMessage 发送订阅消息
func SendSubscribeMessage(accessToken string, req SubscribeMessageRequest) error {
	url := fmt.Sprintf("https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=%s", accessToken)

	jsonData, err := json.Marshal(req)
	if err != nil {
		return fmt.Errorf("failed to marshal request: %w", err)
	}

	resp, err := http.Post(url, "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("failed to send message: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return fmt.Errorf("failed to read response: %w", err)
	}

	var result SubscribeMessageResponse
	if err := json.Unmarshal(body, &result); err != nil {
		return fmt.Errorf("failed to parse response: %w", err)
	}

	if result.ErrCode != 0 {
		return fmt.Errorf("WeChat API error: %d - %s", result.ErrCode, result.ErrMsg)
	}

	return nil
}

// SendNewSubscriptionNotice 发送新订阅通知
func SendNewSubscriptionNotice(appID, appSecret, templateID, toUser, subscriberName string) error {
	accessToken, err := GetAccessToken(appID, appSecret)
	if err != nil {
		return err
	}

	req := SubscribeMessageRequest{
		ToUser:     toUser,
		TemplateID: templateID,
		Page:       "pages/index/index?view=subscriptions",
		Data: map[string]SubscribeMessageData{
			"thing1": {Value: fmt.Sprintf("用户\"%s\"订阅了你", subscriberName)},
			"time2":  {Value: time.Now().Format("2006年01月02日 15:04")},
			"thing3": {Value: "记仇本"},
			"thing4": {Value: "点击查看订阅者信息"},
		},
	}

	return SendSubscribeMessage(accessToken, req)
}

// SendContentUpdateNotice 发送内容更新提醒
func SendContentUpdateNotice(appID, appSecret, templateID, toUser, publisherName, contentSummary string) error {
	accessToken, err := GetAccessToken(appID, appSecret)
	if err != nil {
		return err
	}

	req := SubscribeMessageRequest{
		ToUser:     toUser,
		TemplateID: templateID,
		Page:       "pages/index/index",
		Data: map[string]SubscribeMessageData{
			"thing1": {Value: fmt.Sprintf("%s发布了新的记仇", publisherName)},
			"time2":  {Value: time.Now().Format("2006年01月02日 15:04")},
			"thing3": {Value: contentSummary},
			"thing4": {Value: "点击查看完整内容"},
		},
	}

	return SendSubscribeMessage(accessToken, req)
}

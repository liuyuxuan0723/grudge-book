// 环境配置
// 小程序不支持 process.env，直接配置即可

const config = {
  // 微信小程序配置
  wechatAppId: 'wx4197ae9caa08187a',

  // 后端 API 地址
  apiBaseUrl: 'http://localhost:8080/api/v1',

  // 微信订阅消息模板ID（从微信公众平台获取后替换）
  wechatTmplNewSubscription: 'xYz1234aBcDeFgHiJkLmNoPqRs',
  wechatTmplContentUpdate: 'aBc5678xYzDefGhiJkLmNoPqRs'
}

module.exports = config

// 环境配置
// 小程序不支持 process.env，直接配置即可

const config = {
  // 微信小程序配置
  wechatAppId: 'wx4197ae9caa08187a',

  // 后端 API 地址
  apiBaseUrl: 'http://localhost:8080/api/v1',

  // 微信订阅消息模板ID（仅用于新订阅者通知，从微信公众平台获取后替换）
  wechatTmplNewSubscription: 'tteElk6eQTqQHFOl-7Vj-2Cav07eQLYsOP7MrCYtO0M',

  // 强制开启开发者工具条（含「预览访客模式」按钮）
  // true = 始终显示；false = 仅在开发版(develop)中显示；null/undefined = 跟随 envVersion
  devMode: true,

  // 调试用访客预览：填入 ownerId 后，点「预览访客模式」会直接跳到该用户的记仇本
  debugOwnerId: '',
  debugOwnerName: '测试记仇本'
}

module.exports = config

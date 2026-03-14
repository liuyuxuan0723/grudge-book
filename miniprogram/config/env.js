// 环境配置
// 小程序不支持 process.env，直接配置即可

const config = {
  // 微信小程序配置
  wechatAppId: 'wx4197ae9caa08187a',

  // 微信云开发环境 ID
  cloudEnvId: 'cloud1-3g0trw8if715b98a',

  // 强制开启开发者工具条（含「预览访客模式」按钮）
  // true = 始终显示；false = 仅在开发版(develop)中显示；null/undefined = 跟随 envVersion
  devMode: false,

  // 调试用访客预览：填入 ownerId 后，点「预览访客模式」会直接跳到该用户的记仇本
  debugOwnerId: 'test_user_bob_openid_002',
  debugOwnerName: '测试记仇本'
}

module.exports = config

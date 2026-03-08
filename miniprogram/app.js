const { authApi } = require('./utils/api.js')
const envConfig = require('./config/env.js')

App({
  globalData: {
    // API 基础地址
    apiBaseUrl: envConfig.apiBaseUrl,
    // 微信 App ID
    wechatAppId: envConfig.wechatAppId,
    userInfo: null,
    openId: null
  },

  onLaunch() {
    console.log('App launched, API base URL:', this.globalData.apiBaseUrl)

    // 自动登录
    this.autoLogin()
  },

  // 自动登录
  async autoLogin() {
    try {
      // 检查是否已有 token
      if (authApi.isLoggedIn()) {
        console.log('已登录，跳过自动登录')
        return
      }

      console.log('开始自动登录...')
      const loginResult = await authApi.wechatLogin()

      this.globalData.openId = loginResult.openId
      console.log('自动登录成功，openId:', loginResult.openId)

      if (loginResult.isNew) {
        console.log('新用户首次登录')
      }
    } catch (error) {
      console.error('自动登录失败:', error)
    }
  },

  // 手动登录
  async login() {
    try {
      const loginResult = await authApi.wechatLogin()
      this.globalData.openId = loginResult.openId
      return loginResult
    } catch (error) {
      console.error('登录失败:', error)
      throw error
    }
  },

  // 登出
  logout() {
    authApi.logout()
    this.globalData.userInfo = null
    this.globalData.openId = null
  }
})

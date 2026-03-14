const envConfig = require('./config/env.js')
const usersDB   = require('./db/users.js')

App({
  globalData: {
    wechatAppId: envConfig.wechatAppId,
    userInfo: null,
    openId: null
  },

  onLaunch() {
    wx.cloud.init({ env: envConfig.cloudEnvId, traceUser: true })
    this.initCloudUser()
  },

  async initCloudUser() {
    try {
      this.globalData.openId = await usersDB.ensureExists()
      console.log('云开发用户初始化完成, openId:', this.globalData.openId)
    } catch (err) {
      console.error('initCloudUser 失败:', err)
    }
  },

  // login() 保持兼容，供页面调用
  async login() {
    if (!this.globalData.openId) {
      await this.initCloudUser()
    }
    return { openId: this.globalData.openId }
  },

  logout() {
    this.globalData.userInfo = null
    this.globalData.openId = null
  }
})

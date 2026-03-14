// API 服务层 — 业务逻辑封装，数据库操作委托给 db/ 目录
const usersDB        = require('../db/users.js')
const grudgesDB      = require('../db/grudges.js')
const subscriptionsDB = require('../db/subscriptions.js')
const settingsDB     = require('../db/settings.js')

// 认证 API
const authApi = {
  isLoggedIn() { return true },

  async wechatLogin() {
    const app = getApp()
    await app.initCloudUser()
    return { openId: app.globalData.openId }
  },

  logout() {
    const app = getApp()
    app.globalData.userInfo = null
    app.globalData.openId = null
  }
}

// 记仇记录 API
const grudgeApi = {
  getAll() {
    return grudgesDB.getOwn()
  },

  getPublic(userId) {
    return grudgesDB.getByUser(userId)
  },

  getById(id) {
    return grudgesDB.findByGrudgeId(id)
  },

  create(grudge) {
    return grudgesDB.add(grudge)
  },

  async update(id, grudge) {
    const doc = await grudgesDB.findByGrudgeId(id)
    if (!doc) throw new Error('记录不存在')
    return grudgesDB.update(doc._id, {
      target: grudge.target,
      mood: grudge.mood,
      content: grudge.content,
      imageUrl: grudge.imageUrl || '',
      audioPath: grudge.audioPath || ''
    })
  },

  async delete(id) {
    const doc = await grudgesDB.findByGrudgeId(id)
    if (!doc) throw new Error('记录不存在')
    return grudgesDB.remove(doc._id)
  }
}

// 订阅 API
const subscriptionApi = {
  getAll() {
    return subscriptionsDB.getOwn()
  },

  async getFeed() {
    const subs = await subscriptionsDB.getOwn()
    if (!subs.length) return []
    const grudges = await grudgesDB.getByUsers(subs.map(s => s.targetId))
    return grudges.map(g => {
      const sub = subs.find(s => s.targetId === g._openid)
      return { ...g, publisherName: sub ? sub.name : '' }
    })
  },

  async create(subscription) {
    const subs = await subscriptionsDB.getOwn()
    if (subs.length >= 5) throw new Error('最多只能订阅 5 个人')
    return subscriptionsDB.add(subscription)
  },

  delete(id) {
    return subscriptionsDB.remove(id)
  }
}

// 设置 API
const settingApi = {
  async getAppName() {
    const doc = await settingsDB.get()
    return { appName: doc ? doc.appName : '记仇本' }
  },

  updateAppName(appName) {
    return settingsDB.upsertAppName(appName)
  }
}

module.exports = {
  authApi,
  grudgeApi,
  subscriptionApi,
  settingApi
}

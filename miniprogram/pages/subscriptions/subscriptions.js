const { grudgeApi, subscriptionApi, settingApi, authApi } = require('../../utils/api.js')
const { requestAllSubscribeAuth } = require('../../utils/subscribe.js')

const MOODS = [
  { level: 1, label: '吐槽', color: '#3b82f6', icon: '😒' },
  { level: 2, label: '不爽', color: '#6366f1', icon: '💢' },
  { level: 3, label: '生气', color: '#f97316', icon: '😠' },
  { level: 4, label: '超级气', color: '#ef4444', icon: '😡' },
  { level: 5, label: '记一辈子', color: '#7f1d1d', icon: '💀' }
]

const DEFAULT_SUBS = [
  { id: 'sub1', name: '隔壁老王的记仇本', url: 'https://example.com/laowang' },
  { id: 'sub2', name: '猫主子的复仇录', url: 'https://example.com/cat' },
  { id: 'sub3', name: '打工人的怨念集', url: 'https://example.com/worker' }
]

function dateShort(iso) {
  const d = new Date(iso)
  const pad = n => n < 10 ? '0' + n : String(n)
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

Page({
  data: {
    statusBarHeight: 20,
    contentHeight: 600,

    appName: '记仇本',
    mySubscriptions: [],
    hasSubscribeAuth: false
  },

  onLoad() {
    const info = wx.getWindowInfo()
    this.setData({
      statusBarHeight: info.statusBarHeight || 20
    })
    this.loadData()
  },

  onReady() {
    const info = wx.getWindowInfo()
    wx.createSelectorQuery().select('#appHeader').boundingClientRect(rect => {
      if (rect) {
        const h = info.windowHeight - rect.height - this.data.statusBarHeight
        this.setData({ contentHeight: h })
      }
    }).exec()
  },

  onShow() {
    this.loadData()
  },

  _enrichGrudge(g) {
    const m = MOODS.find(x => x.level === g.mood) || MOODS[2]
    return { ...g, moodIcon: m.icon, moodLabel: m.label, moodColor: m.color, dateShort: dateShort(g.date) }
  },

  loadData() {
    this._loadFromAPI()
  },

  _loadLocalData() {
    const appName = wx.getStorageSync('appName') || '记仇本'
    let subs = wx.getStorageSync('subscriptions')
    if (!subs) {
      subs = DEFAULT_SUBS
      wx.setStorageSync('subscriptions', subs)
    }
    const enrichedSubs = subs.map(s => ({ ...s, firstChar: s.name.charAt(0) }))

    this.setData({
      appName,
      mySubscriptions: enrichedSubs
    })
  },

  async _loadFromAPI() {
    wx.showLoading({ title: '加载中...', mask: true })

    try {
      if (!authApi.isLoggedIn()) {
        console.log('未登录，尝试自动登录...')
        const app = getApp()
        await app.login()
      }

      const [appNameData, subsData] = await Promise.all([
        settingApi.getAppName(),
        subscriptionApi.getAll()
      ])

      const appName = appNameData.appName || '记仇本'

      let subscriptions = subsData || []
      // 只使用从 API 返回的真实数据，不再使用 DEFAULT_SUBS 假数据
      subscriptions = subscriptions.map(s => ({
        id: s.id, // 这是数据库的数字 ID
        name: s.name,
        targetId: s.targetId, // 目标用户 ID
        url: `user/${s.targetId}`, // 用于显示的 URL
        firstChar: s.name.charAt(0)
      }))

      this.setData({
        appName,
        mySubscriptions: subscriptions
      })
    } catch (err) {
      console.error('加载数据失败:', err)

      if (err.message && err.message.includes('登录')) {
        wx.showModal({
          title: '需要登录',
          content: '请先登录后再使用',
          showCancel: false,
          confirmText: '重新登录',
          success: async (res) => {
            if (res.confirm) {
              try {
                const app = getApp()
                await app.login()
                this._loadFromAPI()
              } catch (loginErr) {
                console.error('登录失败:', loginErr)
                wx.showToast({
                  title: '登录失败',
                  icon: 'none'
                })
              }
            }
          }
        })
      } else {
        wx.showToast({
          title: '加载失败，使用本地数据',
          icon: 'none',
          duration: 2000
        })
        this._loadLocalData()
      }
    } finally {
      wx.hideLoading()
    }
  },

  // 请求订阅消息授权（必须由用户点击触发）
  async requestSubscribePermission() {
    try {
      const result = await requestAllSubscribeAuth()
      if (result.newSubscription && result.contentUpdate) {
        console.log('订阅消息授权成功')
        this.setData({ hasSubscribeAuth: true })
        wx.showToast({ title: '授权成功', icon: 'success' })
      } else {
        console.log('部分订阅消息授权被拒绝')
        wx.showToast({ title: '部分授权被拒绝', icon: 'none' })
      }
    } catch (error) {
      console.error('请求订阅消息授权失败:', error)
      wx.showToast({ title: '授权失败', icon: 'none' })
    }
  },

  unsubscribe(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '取消订阅',
      content: '确定取消订阅这个记仇本吗？',
      confirmText: '取消订阅',
      confirmColor: '#c0392b',
      cancelText: '再想想',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '取消中...', mask: true })

          // 调用后端 API 取消订阅
          subscriptionApi.delete(id)
            .then(() => {
              const subs = this.data.mySubscriptions.filter(s => s.id !== id)
              this.setData({ mySubscriptions: subs })
              wx.showToast({ title: '已取消订阅', icon: 'success' })
            })
            .catch(err => {
              console.error('取消订阅失败:', err)
              wx.showToast({ title: '取消失败', icon: 'error' })
            })
            .finally(() => {
              wx.hideLoading()
            })
        }
      }
    })
  },

  visitSubscription(e) {
    const { id, name } = e.currentTarget.dataset

    // 从订阅列表中找到对应的订阅
    const subscription = this.data.mySubscriptions.find(s => s.id === id)
    if (!subscription) {
      wx.showToast({ title: '订阅信息不存在', icon: 'none' })
      return
    }

    const targetUserId = subscription.targetId // 使用 targetId 字段

    wx.showLoading({ title: '加载中...', mask: true })

    // 加载目标用户的记仇记录
    grudgeApi.getPublic(targetUserId)
      .then(grudgesData => {
        // 处理数据
        const grudges = (grudgesData || []).map(g => {
          return this._enrichGrudge({
            id: g.grudgeId,
            date: g.date,
            createdAt: g.createdAt,
            target: g.target,
            mood: g.mood,
            content: g.content,
            imageUrl: g.imageUrl || null,
            audioPath: g.audioPath || null
          })
        })

        // 跳转到日记页面查看订阅内容
        wx.navigateTo({
          url: `/pages/diary/diary?viewSubscription=true&subscriptionName=${encodeURIComponent(name)}`
        })

        wx.showToast({ title: `已进入 ${name}`, icon: 'success' })
      })
      .catch(err => {
        console.error('加载订阅内容失败:', err)
        wx.showToast({ title: '加载失败', icon: 'none' })
      })
      .finally(() => {
        wx.hideLoading()
      })
  },

  onShareAppMessage() {
    return {
      title: `${this.data.appName} - 来看看我记了什么仇！`,
      path: '/pages/subscriptions/subscriptions'
    }
  }
})

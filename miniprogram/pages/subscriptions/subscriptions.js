const { subscriptionApi, settingApi, authApi } = require('../../utils/api.js')

const MOODS = [
  { level: 1, label: '不爽', color: '#6366f1', icon: '💢' },
  { level: 2, label: '生气', color: '#f97316', icon: '😠' },
  { level: 3, label: '超级气', color: '#ef4444', icon: '😡' },
  { level: 4, label: '伤心', color: '#60a5fa', icon: '😭' },
  { level: 5, label: '记一辈子', color: '#7f1d1d', icon: '💀' }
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
    feedItems: [],
    feedLoading: false,

    subInputId: '',
    subInputName: '',
    subModalOpen: false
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

  async _loadFromAPI() {
    wx.showLoading({ title: '加载中...', mask: true })

    try {
      if (!authApi.isLoggedIn()) {
        console.log('未登录，尝试自动登录...')
        const app = getApp()
        await app.login()
      }

      const [appNameData, subsData, feedData] = await Promise.all([
        settingApi.getAppName(),
        subscriptionApi.getAll(),
        subscriptionApi.getFeed()
      ])

      const appName = appNameData.appName || '记仇本'

      let subscriptions = subsData || []
      subscriptions = subscriptions.map(s => ({
        id: s._id,
        name: s.name,
        targetId: s.targetId,
        url: `user/${s.targetId}`,
        firstChar: s.name.charAt(0)
      }))

      const feedItems = (feedData || []).map(item => this._enrichGrudge({
        ...item,
        id: item.grudgeId,
        publisherName: item.publisherName
      }))

      this.setData({
        appName,
        mySubscriptions: subscriptions,
        feedItems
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
          title: '加载失败，请稍后重试',
          icon: 'none',
          duration: 2000
        })
      }
    } finally {
      wx.hideLoading()
    }
  },

  openSubModal() {
    this.setData({ subModalOpen: true })
  },

  closeSubModal() {
    this.setData({ subModalOpen: false })
  },

  stopPropagation() {},

  onSubIdInput(e) {
    this.setData({ subInputId: e.detail.value.trim() })
  },

  onSubNameInput(e) {
    this.setData({ subInputName: e.detail.value.trim() })
  },

  async doSubscribeById() {
    const { subInputId, subInputName, mySubscriptions } = this.data
    if (!subInputId) return

    if (mySubscriptions.some(s => s.targetId === subInputId)) {
      wx.showToast({ title: '已经订阅过了', icon: 'none' })
      return
    }

    const name = subInputName || '记仇本'
    wx.showLoading({ title: '订阅中...', mask: true })
    try {
      await subscriptionApi.create({ targetId: subInputId, name })
      this.setData({ subInputId: '', subInputName: '', subModalOpen: false })
      wx.showToast({ title: '订阅成功', icon: 'success' })
      this.loadData()
    } catch (err) {
      wx.showToast({ title: err.message || '订阅失败', icon: 'none' })
    } finally {
      wx.hideLoading()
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

    const subscription = this.data.mySubscriptions.find(s => s.id === id)
    if (!subscription) {
      wx.showToast({ title: '订阅信息不存在', icon: 'none' })
      return
    }

    wx.navigateTo({
      url: `/pages/viewer/viewer?ownerId=${subscription.targetId}&ownerName=${encodeURIComponent(name)}`
    })
  },

  onShareAppMessage() {
    return {
      title: `${this.data.appName} - 来看看我记了什么仇！`,
      path: '/pages/subscriptions/subscriptions'
    }
  }
})

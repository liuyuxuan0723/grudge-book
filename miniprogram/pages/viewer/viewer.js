const { grudgeApi, subscriptionApi, authApi } = require('../../utils/api.js')

const MOODS = [
  { level: 1, label: '不爽', color: '#6366f1', icon: '💢' },
  { level: 2, label: '生气', color: '#f97316', icon: '😠' },
  { level: 3, label: '超级气', color: '#ef4444', icon: '😡' },
  { level: 4, label: '伤心', color: '#60a5fa', icon: '😭' },
  { level: 5, label: '记一辈子', color: '#7f1d1d', icon: '💀' }
]

function pad(n) { return n < 10 ? '0' + n : String(n) }
function dateShort(iso) {
  const d = new Date(iso)
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function dateFull(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}年${pad(d.getMonth() + 1)}月${pad(d.getDate())}日`
}
function dateTime(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

let audioCtx = null

Page({
  data: {
    statusBarHeight: 20,
    contentHeight: 600,

    ownerId: '',
    ownerName: '记仇本',
    isSubscribed: false,
    isSubscribing: false,

    grudges: [],
    leftColumn: [],
    rightColumn: [],

    isDetailOpen: false,
    detailGrudge: null
  },

  onLoad(options) {
    const info = wx.getWindowInfo()
    this.setData({
      statusBarHeight: info.statusBarHeight || 20,
      ownerId: options.ownerId || '',
      ownerName: decodeURIComponent(options.ownerName || '记仇本')
    })
    this._load()
  },

  onReady() {
    const info = wx.getWindowInfo()
    wx.createSelectorQuery().select('#viewerHeader').boundingClientRect(rect => {
      if (rect) {
        this.setData({ contentHeight: info.windowHeight - rect.height })
      }
    }).exec()
  },

  _enrichGrudge(g) {
    const m = MOODS.find(x => x.level === g.mood) || MOODS[2]
    return { ...g, moodIcon: m.icon, moodLabel: m.label, moodColor: m.color, dateShort: dateShort(g.date) }
  },

  async _load() {
    wx.showLoading({ title: '加载中...', mask: true })
    try {
      if (!authApi.isLoggedIn()) {
        const app = getApp()
        await app.login()
      }

      const [grudgesData, subsData] = await Promise.all([
        grudgeApi.getPublic(this.data.ownerId),
        subscriptionApi.getAll()
      ])

      const grudges = (grudgesData || []).map(g => this._enrichGrudge({
        id: g.grudgeId,
        date: g.date,
        createdAt: g.createdAt,
        target: g.target,
        mood: g.mood,
        content: g.content,
        imageUrl: g.imageUrl || null,
        audioPath: g.audioPath || null
      }))

      const isSubscribed = (subsData || []).some(s => s.targetId === this.data.ownerId)

      this.setData({
        grudges,
        isSubscribed,
        leftColumn: grudges.filter((_, i) => i % 2 === 0),
        rightColumn: grudges.filter((_, i) => i % 2 === 1)
      })
    } catch (err) {
      console.error('加载失败:', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  goBack() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({ url: '/pages/diary/diary' })
    }
  },

  async subscribeOwner() {
    if (this.data.isSubscribed || this.data.isSubscribing) return
    this.setData({ isSubscribing: true })
    wx.showLoading({ title: '订阅中...', mask: true })
    try {
      await subscriptionApi.create({
        targetId: this.data.ownerId,
        name: this.data.ownerName,
        avatar: ''
      })
      this.setData({ isSubscribed: true })
      wx.showToast({ title: '订阅成功！', icon: 'success' })
    } catch (err) {
      wx.showToast({ title: err.message || '订阅失败', icon: 'none' })
    } finally {
      wx.hideLoading()
      this.setData({ isSubscribing: false })
    }
  },

  openDetail(e) {
    const id = e.currentTarget.dataset.id
    const grudge = this.data.grudges.find(g => g.id === id)
    if (!grudge) return
    this.setData({
      isDetailOpen: true,
      detailGrudge: {
        ...grudge,
        dateDisplay: dateFull(grudge.date),
        createdAtDisplay: dateTime(grudge.createdAt),
        moodFlames: Array.from({ length: grudge.mood }, (_, i) => i)
      }
    })
  },

  closeDetail() {
    this.setData({ isDetailOpen: false, detailGrudge: null })
  },

  playAudio(e) {
    const id = e.currentTarget.dataset.id
    const g = this.data.grudges.find(x => x.id === id)
    if (!g) return
    if (g.audioPath) {
      if (audioCtx) { try { audioCtx.destroy() } catch (_) {} }
      audioCtx = wx.createInnerAudioContext()
      audioCtx.src = g.audioPath
      audioCtx.play()
      wx.showToast({ title: '正在播放...', icon: 'none' })
    } else {
      wx.showModal({ title: '🔊 内容播报', content: g.content, showCancel: false, confirmText: '收到' })
    }
  },

  stopPropagation() {}
})

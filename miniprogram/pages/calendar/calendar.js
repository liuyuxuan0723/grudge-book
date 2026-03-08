const { grudgeApi, settingApi, authApi } = require('../../utils/api.js')

const MOODS = [
  { level: 1, label: '吐槽', color: '#3b82f6', icon: '😒' },
  { level: 2, label: '不爽', color: '#6366f1', icon: '💢' },
  { level: 3, label: '生气', color: '#f97316', icon: '😠' },
  { level: 4, label: '超级气', color: '#ef4444', icon: '😡' },
  { level: 5, label: '记一辈子', color: '#7f1d1d', icon: '💀' }
]

const QUOTES = [
  '每一天都是新的开始，每一页都是新的篇章。 —— 《记仇日记》',
  '铭记每一份委屈，才能更好地成长。 —— 佚名',
  '生气是拿别人的错误惩罚自己，而记录是为了不忘初心。',
  '心里有仇，才有动力。 —— 网络名言',
  '有些人，你忘不了他，不是因为爱，而是因为气。',
  '仇恨是一种动力，记录是一种力量。 —— 《仇恨哲学》',
]

function pad(n) { return n < 10 ? '0' + n : String(n) }

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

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

function buildCalendarDays(year, month, grudges, selectedDate) {
  const daysInMonth = new Date(year, month, 0).getDate()
  const firstWeekday = new Date(year, month - 1, 1).getDay()
  const today = todayStr()
  const days = []

  for (let i = 0; i < firstWeekday; i++) {
    days.push({ empty: true, key: `e${i}` })
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${year}-${pad(month)}-${pad(d)}`
    const dayGrudges = grudges.filter(g => g.date.startsWith(ds))
    const moodSet = new Set(dayGrudges.map(g => g.mood))
    days.push({
      empty: false,
      key: ds,
      d,
      dateStr: ds,
      hasGrudges: dayGrudges.length > 0,
      grudgeCount: dayGrudges.length,
      moodCount: moodSet.size,
      isSelected: ds === selectedDate,
      isToday: ds === today
    })
  }
  return days
}

let audioCtx = null

Page({
  data: {
    statusBarHeight: 20,
    contentHeight: 600,

    appName: '记仇本',
    grudges: [],

    calendarYear: new Date().getFullYear(),
    calendarMonth: new Date().getMonth() + 1,
    calendarMonthLabel: `${new Date().getFullYear()}年${pad(new Date().getMonth() + 1)}月`,
    calendarDays: [],
    selectedDate: todayStr(),
    selectedGrudges: [],

    moodStats: MOODS.map(m => ({ ...m, count: 0, heightPct: 5 })),
    statsTotal: 0,
    statsMonthly: 0,
    statsTargets: 0,
    statsAvgLabel: '平静',
    statsPrimaryLabel: '平静',

    quote: QUOTES[0],
    moods: MOODS
  },

  onLoad() {
    const info = wx.getWindowInfo()
    this.setData({
      statusBarHeight: info.statusBarHeight || 20,
      quote: QUOTES[Math.floor(Math.random() * QUOTES.length)],
      calendarMonthLabel: this._monthLabel(
        new Date().getFullYear(),
        new Date().getMonth() + 1
      )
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

  _monthLabel(year, month) {
    return `${year}年${pad(month)}月`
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

      const [grudgesData, appNameData] = await Promise.all([
        grudgeApi.getAll(),
        settingApi.getAppName()
      ])

      const grudges = grudgesData.map(g => {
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

      const appName = appNameData.appName || '记仇本'

      this.setData({
        grudges,
        appName
      })

      this.updateCalendar(grudges)
      this.updateStats(grudges)
      wx.setNavigationBarTitle({ title: appName })
    } catch (err) {
      console.error('加载数据失败:', err)
      wx.showToast({
        title: '加载失败',
        icon: 'none',
        duration: 2000
      })
    } finally {
      wx.hideLoading()
    }
  },

  updateCalendar(grudges) {
    if (!grudges) grudges = this.data.grudges
    const { calendarYear, calendarMonth, selectedDate } = this.data

    const days = buildCalendarDays(calendarYear, calendarMonth, grudges, selectedDate)
    const sel = grudges
      .filter(g => g.date.startsWith(selectedDate))
      .map(g => ({
        ...g,
        dateDisplay: dateFull(g.date),
        createdAtDisplay: dateTime(g.createdAt),
        moodFlames: Array.from({ length: g.mood }, (_, i) => i)
      }))

    this.setData({
      calendarDays: days,
      selectedGrudges: sel,
      calendarMonthLabel: this._monthLabel(calendarYear, calendarMonth)
    })
  },

  updateStats(grudges) {
    if (!grudges) grudges = this.data.grudges
    const { calendarYear, calendarMonth } = this.data
    const ms = `${calendarYear}-${pad(calendarMonth)}`
    const monthly = grudges.filter(g => g.date && g.date.startsWith(ms))

    // 计算每个情绪等级的数量
    const counts = MOODS.map(m => monthly.filter(g => g.mood === m.level).length)
    const maxC = Math.max(...counts, 1) // 确保至少为1，避免除零错误

    const moodStats = MOODS.map(m => {
      const count = monthly.filter(g => g.mood === m.level).length
      return { ...m, count, heightPct: Math.max((count / maxC) * 100, 5) }
    })

    const avgLevel = monthly.length > 0
      ? Math.round(monthly.reduce((s, g) => s + (g.mood || 0), 0) / monthly.length)
      : 0
    const sorted = [...moodStats].sort((a, b) => b.count - a.count)
    const primaryLabel = monthly.length > 0 && sorted[0].count > 0 ? sorted[0].label : '平静'
    const avgLabel = avgLevel > 0 ? (MOODS.find(m => m.level === avgLevel) || {}).label || '平静' : '平静'
    const uniqueTargets = new Set(monthly.map(g => g.target).filter(Boolean)).size

    this.setData({
      moodStats,
      statsTotal: grudges.length,
      statsMonthly: monthly.length,
      statsTargets: uniqueTargets,
      statsAvgLabel: avgLabel,
      statsPrimaryLabel: primaryLabel
    })
  },

  // ── Calendar ─────────────────────────────────────────────────

  prevMonth() {
    let { calendarYear: y, calendarMonth: m } = this.data
    m--; if (m < 1) { m = 12; y-- }
    this.setData({ calendarYear: y, calendarMonth: m })
    this.updateCalendar(); this.updateStats()
  },

  nextMonth() {
    let { calendarYear: y, calendarMonth: m } = this.data
    m++; if (m > 12) { m = 1; y++ }
    this.setData({ calendarYear: y, calendarMonth: m })
    this.updateCalendar(); this.updateStats()
  },

  selectDate(e) {
    const ds = e.currentTarget.dataset.date
    if (!ds) return
    this.setData({ selectedDate: ds })
    this.updateCalendar()
  },

  // ── Day record actions ──────────────────────────────────────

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
      wx.showModal({
        title: '🔊 内容播报',
        content: g.content,
        showCancel: false,
        confirmText: '收到'
      })
    }
  },

  editGrudge(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/diary/diary?editId=${id}`
    })
  },

  shareGrudge(e) {
    const id = e.currentTarget.dataset.id
    const g = this.data.grudges.find(x => x.id === id)
    if (!g) return
    wx.showToast({ title: '请使用右上角菜单分享', icon: 'none', duration: 2000 })
  },

  onShareAppMessage() {
    return {
      title: `${this.data.appName} - 来看看我记了什么仇！`,
      path: '/pages/calendar/calendar'
    }
  }
})

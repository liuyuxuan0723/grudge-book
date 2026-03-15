const { grudgeApi, settingApi, authApi } = require('../../utils/api.js')
const envConfig = require('../../config/env.js')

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

let recorderManager = null
let audioCtx = null

Page({
  data: {
    statusBarHeight: 20,
    contentHeight: 600,

    appName: '记仇本',
    isEditingName: false,
    subscriberCount: 0,
    isDev: false,


    grudges: [],
    leftColumn: [],
    rightColumn: [],

    isModalOpen: false,
    editingId: null,
    formTarget: '',
    formMood: 3,
    formContent: '',
    formImage: null,
    formAudio: null,
    isRecording: false,

    isDetailOpen: false,
    detailGrudge: null,

    moods: MOODS
  },

  onLoad(options) {
    const info = wx.getWindowInfo()
    const { envVersion } = wx.getAccountInfoSync().miniProgram
    const isDev = envConfig.devMode != null
      ? !!envConfig.devMode
      : envVersion === 'develop'
    this.setData({
      statusBarHeight: info.statusBarHeight || 20,
      isDev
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
        const app = getApp()
        await app.login()
      }

      const [grudgesData, appNameData] = await Promise.all([
        grudgeApi.getAll(),
        settingApi.getAppName()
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

      const appName = appNameData.appName || '记仇本'

      this.setData({
        grudges,
        appName,
        leftColumn: grudges.filter((_, i) => i % 2 === 0),
        rightColumn: grudges.filter((_, i) => i % 2 === 1)
      })

      wx.setNavigationBarTitle({ title: appName })
    } catch (err) {
      console.error('加载数据失败:', err)
      wx.showToast({ title: '加载失败', icon: 'none', duration: 2000 })
    } finally {
      wx.hideLoading()
    }
  },

  // ── Name editing ────────────────────────────────────────────

  startEditName() {
    this.setData({ isEditingName: true })
  },
  onNameInput(e) {
    this.setData({ appName: e.detail.value })
  },
  onNameSave() {
    this.setData({ isEditingName: false })

    settingApi.updateAppName(this.data.appName)
      .then(() => {
        wx.setNavigationBarTitle({ title: this.data.appName })
        wx.showToast({ title: '已保存', icon: 'success' })
      })
      .catch(err => {
        console.error('保存应用名称失败:', err)
        wx.setStorageSync('appName', this.data.appName)
        wx.setNavigationBarTitle({ title: this.data.appName })
      })
  },

  // ── Grudge CRUD ─────────────────────────────────────────────

  openAddModal() {
    this.setData({
      isModalOpen: true,
      editingId: null,
      formTarget: '',
      formMood: 3,
      formContent: '',
      formImage: null,
      formAudio: null
    })
  },

  closeModal() {
    if (this.data.isRecording) this._stopRecording()
    this.setData({ isModalOpen: false, editingId: null })
  },

  editGrudge(e) {
    const id = e.currentTarget.dataset.id
    const g = this.data.grudges.find(x => x.id === id)
    if (!g) return
    this.setData({
      isDetailOpen: false,
      isModalOpen: true,
      editingId: id,
      formTarget: g.target || '',
      formMood: g.mood,
      formContent: g.content,
      formImage: g.imageUrl || null,
      formAudio: g.audioPath || null
    })
  },

  deleteGrudge(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条仇记吗？气消了？',
      confirmText: '删掉',
      confirmColor: '#c0392b',
      cancelText: '留着',
      success: res => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...', mask: true })

          grudgeApi.delete(id)
            .then(() => {
              this.setData({ isDetailOpen: false })
              this.loadData()
              wx.showToast({ title: '已删除', icon: 'success' })
            })
            .catch(err => {
              console.error('删除失败:', err)
              wx.showToast({ title: '删除失败', icon: 'error' })
            })
            .finally(() => {
              wx.hideLoading()
            })
        }
      }
    })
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
      wx.showModal({
        title: '🔊 内容播报',
        content: g.content,
        showCancel: false,
        confirmText: '收到'
      })
    }
  },

  saveGrudge() {
    const { editingId, formTarget, formMood, formContent, formImage, formAudio } = this.data
    if (!formContent.trim()) {
      wx.showToast({ title: '请写点什么...', icon: 'none' })
      return
    }

    wx.showLoading({ title: editingId ? '更新中...' : '保存中...', mask: true })

    const grudgeData = {
      id: editingId || Date.now().toString(),
      date: new Date().toISOString(),
      target: formTarget,
      mood: formMood,
      content: formContent,
      imageUrl: formImage || '',
      audioPath: formAudio || ''
    }

    const apiCall = editingId
      ? grudgeApi.update(editingId, grudgeData)
      : grudgeApi.create(grudgeData)

    apiCall
      .then(() => {
        this.setData({ isModalOpen: false, editingId: null })
        this.loadData()
        wx.showToast({ title: editingId ? '已更新' : '记下了！', icon: 'success' })
      })
      .catch(err => {
        console.error('保存失败:', err)
        wx.showToast({ title: '保存失败，请重试', icon: 'error' })
      })
      .finally(() => {
        wx.hideLoading()
      })
  },

  // ── Form ────────────────────────────────────────────────────

  onFormTargetInput(e) { this.setData({ formTarget: e.detail.value }) },
  onFormContentInput(e) { this.setData({ formContent: e.detail.value }) },
  selectMood(e) { this.setData({ formMood: e.currentTarget.dataset.level }) },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: res => {
        const tmp = res.tempFiles[0].tempFilePath
        const ext = tmp.split('.').pop() || 'jpg'
        const cloudPath = `images/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
        wx.showLoading({ title: '上传中...', mask: true })
        wx.cloud.uploadFile({
          cloudPath,
          filePath: tmp,
          success: r => this.setData({ formImage: r.fileID }),
          fail: () => this.setData({ formImage: tmp }),
          complete: () => wx.hideLoading()
        })
      }
    })
  },

  removeImage() { this.setData({ formImage: null }) },

  toggleRecording() {
    if (this.data.isRecording) {
      this._stopRecording()
    } else {
      this._startRecording()
    }
  },

  _startRecording() {
    wx.getSetting({
      success: res => {
        if (res.authSetting['scope.record'] === false) {
          wx.openSetting({ success: () => this._doStartRecording() })
        } else {
          wx.authorize({
            scope: 'scope.record',
            success: () => this._doStartRecording(),
            fail: () => wx.showToast({ title: '需要录音权限', icon: 'none' })
          })
        }
      }
    })
  },

  _doStartRecording() {
    if (!recorderManager) {
      recorderManager = wx.getRecorderManager()
      recorderManager.onStop(res => {
        const cloudPath = `audios/${Date.now()}_${Math.random().toString(36).slice(2)}.mp3`
        wx.showLoading({ title: '上传录音...', mask: true })
        wx.cloud.uploadFile({
          cloudPath,
          filePath: res.tempFilePath,
          success: r => {
            this.setData({ formAudio: r.fileID, isRecording: false })
            wx.showToast({ title: '录音完成', icon: 'success' })
          },
          fail: () => {
            this.setData({ formAudio: res.tempFilePath, isRecording: false })
          },
          complete: () => wx.hideLoading()
        })
      })
      recorderManager.onError(() => {
        this.setData({ isRecording: false })
        wx.showToast({ title: '录音出错', icon: 'none' })
      })
    }
    recorderManager.start({ duration: 60000, sampleRate: 44100, numberOfChannels: 1, encodeBitRate: 128000, format: 'mp3' })
    this.setData({ isRecording: true })
    wx.showToast({ title: '录音中...', icon: 'none', duration: 60000 })
  },

  _stopRecording() {
    if (recorderManager) recorderManager.stop()
    wx.hideToast()
    this.setData({ isRecording: false })
  },

  // ── Detail Modal ────────────────────────────────────────────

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

  stopPropagation() {},

  copyMyId() {
    const app = getApp()
    const openId = app.globalData.openId
    if (!openId) {
      wx.showToast({ title: '初始化中，请稍后', icon: 'none' })
      return
    }
    wx.setClipboardData({
      data: openId,
      success: () => {
        wx.showToast({ title: '已复制，发给好友吧', icon: 'success' })
      }
    })
  },

  previewViewerMode() {
    const ownerId = envConfig.debugOwnerId || 'debug_test_user'
    const ownerName = encodeURIComponent(envConfig.debugOwnerName || '测试记仇本')
    wx.navigateTo({
      url: `/pages/viewer/viewer?ownerId=${ownerId}&ownerName=${ownerName}`
    })
  },

  onShareAppMessage() {
    const app = getApp()
    const openId = app.globalData.openId || ''
    const ownerName = encodeURIComponent(this.data.appName)
    return {
      title: `${this.data.appName} - 来看看我记了什么仇！`,
      path: `/pages/viewer/viewer?ownerId=${openId}&ownerName=${ownerName}`
    }
  }
})

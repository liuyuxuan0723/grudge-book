// API 服务工具类
const envConfig = require('../config/env.js')

// API 基础地址
const API_BASE_URL = envConfig.apiBaseUrl

// 存储 token 的 key
const TOKEN_KEY = 'auth_token'

// 获取存储的 token
function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || ''
}

// 保存 token
function saveToken(token) {
  wx.setStorageSync(TOKEN_KEY, token)
}

// 清除 token
function clearToken() {
  wx.removeStorageSync(TOKEN_KEY)
}

// 通用请求方法
function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const token = getToken()
    const headers = {
      'Content-Type': 'application/json',
      ...options.header
    }

    // 如果有 token，添加到 Authorization header
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    wx.request({
      url: `${API_BASE_URL}${url}`,
      method: options.method || 'GET',
      data: options.data,
      header: headers,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else if (res.statusCode === 401) {
          // token 过期或无效，清除本地 token
          clearToken()
          reject(new Error('登录已过期，请重新登录'))
        } else {
          reject(new Error(res.data.error || '请求失败'))
        }
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

// 认证 API
const authApi = {
  // 微信登录
  async wechatLogin() {
    // 获取微信登录 code
    const loginRes = await new Promise((resolve, reject) => {
      wx.login({
        success: resolve,
        fail: reject
      })
    })

    if (!loginRes.code) {
      throw new Error('获取登录凭证失败')
    }

    // 调用后端接口
    const result = await request('/auth/wechat', {
      method: 'POST',
      data: { code: loginRes.code }
    })

    // 保存 token
    if (result.token) {
      saveToken(result.token)
    }

    return result
  },

  // 登出
  logout() {
    clearToken()
  },

  // 检查是否已登录
  isLoggedIn() {
    return !!getToken()
  }
}

// 用户 API
const userApi = {
  // 获取用户信息
  getInfo() {
    return request('/user/info')
  },

  // 更新用户信息
  updateInfo(userInfo) {
    return request('/user/info', {
      method: 'PUT',
      data: {
        nickname: userInfo.nickname || '',
        avatarUrl: userInfo.avatarUrl || ''
      }
    })
  }
}

// 记仇记录 API
const grudgeApi = {
  // 获取所有记录
  getAll() {
    return request('/grudges')
  },

  // 获取指定用户的公开记录（用于订阅查看）
  getPublic(userId) {
    return request(`/grudges/user/${userId}`)
  },

  // 获取单条记录
  getById(id) {
    return request(`/grudges/${id}`)
  },

  // 创建记录
  create(grudge) {
    return request('/grudges', {
      method: 'POST',
      data: {
        grudgeId: grudge.id,
        date: grudge.date,
        target: grudge.target,
        mood: grudge.mood,
        content: grudge.content,
        imageUrl: grudge.imageUrl || '',
        audioPath: grudge.audioPath || ''
      }
    })
  },

  // 更新记录
  update(id, grudge) {
    return request(`/grudges/${id}`, {
      method: 'PUT',
      data: {
        target: grudge.target,
        mood: grudge.mood,
        content: grudge.content,
        imageUrl: grudge.imageUrl || '',
        audioPath: grudge.audioPath || ''
      }
    })
  },

  // 删除记录
  delete(id) {
    return request(`/grudges/${id}`, {
      method: 'DELETE'
    })
  }
}

// 订阅 API
const subscriptionApi = {
  // 获取订阅列表
  getAll() {
    return request('/subscriptions')
  },

  // 获取订阅动态 feed（所有订阅用户的最新记仇）
  getFeed() {
    return request('/subscriptions/feed')
  },

  // 添加订阅
  create(subscription) {
    return request('/subscriptions', {
      method: 'POST',
      data: {
        targetId: subscription.targetId,
        name: subscription.name,
        avatar: subscription.avatar || ''
      }
    })
  },

  // 取消订阅
  delete(id) {
    return request(`/subscriptions/${id}`, {
      method: 'DELETE'
    })
  }
}

// 设置 API
const settingApi = {
  // 获取应用名称
  getAppName() {
    return request('/settings/appname')
  },

  // 更新应用名称
  updateAppName(appName) {
    return request('/settings/appname', {
      method: 'PUT',
      data: { appName }
    })
  }
}

module.exports = {
  authApi,
  userApi,
  grudgeApi,
  subscriptionApi,
  settingApi,
  getToken,
  saveToken,
  clearToken
}

// 订阅消息工具（仅保留一次性订阅：新订阅者通知）
const envConfig = require('../config/env.js')

// 请求订阅消息授权
function requestSubscribeMessage(templateIds) {
  return new Promise((resolve, reject) => {
    wx.requestSubscribeMessage({
      tmplIds: templateIds,
      success: (res) => {
        console.log('订阅消息授权结果:', res)
        resolve(res)
      },
      fail: (err) => {
        console.error('请求订阅消息授权失败:', err)
        reject(err)
      }
    })
  })
}

// 请求新订阅通知授权（当别人订阅你时，你能收到一次性推送）
async function requestNewSubscriptionAuth() {
  const templateId = envConfig.wechatTmplNewSubscription
  try {
    const result = await requestSubscribeMessage([templateId])
    return result[templateId] === 'accept'
  } catch (error) {
    return false
  }
}

module.exports = {
  requestSubscribeMessage,
  requestNewSubscriptionAuth
}

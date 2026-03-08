// 订阅消息工具
const envConfig = require('../config/env.js')

// 请求订阅消息授权
export function requestSubscribeMessage(templateIds) {
  return new Promise((resolve, reject) => {
    wx.requestSubscribeMessage({
      tmplIds: templateIds,
      success: (res) => {
        // res 格式: { 'templateId1': 'accept', 'templateId2': 'reject' }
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

// 请求新订阅通知授权
export async function requestNewSubscriptionAuth() {
  const templateId = envConfig.wechatTmplNewSubscription

  try {
    const result = await requestSubscribeMessage([templateId])
    return result[templateId] === 'accept'
  } catch (error) {
    return false
  }
}

// 请求内容更新提醒授权
export async function requestContentUpdateAuth() {
  const templateId = envConfig.wechatTmplContentUpdate

  try {
    const result = await requestSubscribeMessage([templateId])
    return result[templateId] === 'accept'
  } catch (error) {
    return false
  }
}

// 一次性请求所有订阅消息授权
export async function requestAllSubscribeAuth() {
  const templateIds = [
    envConfig.wechatTmplNewSubscription,
    envConfig.wechatTmplContentUpdate
  ]

  try {
    const result = await requestSubscribeMessage(templateIds)
    return {
      newSubscription: result[templateIds[0]] === 'accept',
      contentUpdate: result[templateIds[1]] === 'accept'
    }
  } catch (error) {
    return {
      newSubscription: false,
      contentUpdate: false
    }
  }
}

module.exports = {
  requestSubscribeMessage,
  requestNewSubscriptionAuth,
  requestContentUpdateAuth,
  requestAllSubscribeAuth
}

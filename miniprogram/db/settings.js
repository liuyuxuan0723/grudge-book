// 集合：settings
// 安全规则：read/write = doc._openid == auth.openid（仅自己）
// 每个用户最多 1 条（upsert 语义）

function col() {
  return wx.cloud.database().collection('settings')
}

module.exports = {
  async get() {
    const { data } = await col().where({ _openid: '{openid}' }).get()
    return (data && data[0]) || null
  },

  async upsertAppName(appName) {
    const existing = await module.exports.get()
    const now = new Date().toISOString()
    if (existing) {
      await col().doc(existing._id).update({ data: { appName, updatedAt: now } })
    } else {
      await col().add({ data: { appName, updatedAt: now } })
    }
  }
}

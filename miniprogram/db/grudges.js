// 集合：grudges
// 安全规则：read = true（公开可读），write = doc._openid == auth.openid（仅自己写）

function col() {
  return wx.cloud.database().collection('grudges')
}

module.exports = {
  // 获取当前用户所有记录（按 date 降序）
  async getOwn() {
    const { data } = await col()
      .where({ _openid: '{openid}' })
      .orderBy('date', 'desc')
      .get()
    return data || []
  },

  // 获取指定用户的公开记录
  async getByUser(openid) {
    const { data } = await col()
      .where({ _openid: openid })
      .orderBy('date', 'desc')
      .get()
    return data || []
  },

  // 按 grudgeId 查单条（当前用户）
  async findByGrudgeId(grudgeId) {
    const { data } = await col()
      .where({ _openid: '{openid}', grudgeId })
      .get()
    return (data && data[0]) || null
  },

  // 批量按 openid 列表查记录（用于 feed）
  async getByUsers(openids) {
    const db = wx.cloud.database()
    const { data } = await db.collection('grudges')
      .where({ _openid: db.command.in(openids) })
      .orderBy('date', 'desc')
      .get()
    return data || []
  },

  async add(grudge) {
    await col().add({
      data: {
        grudgeId: grudge.id,
        date: grudge.date,
        target: grudge.target,
        mood: grudge.mood,
        content: grudge.content,
        imageUrl: grudge.imageUrl || '',
        audioPath: grudge.audioPath || '',
        createdAt: new Date().toISOString()
      }
    })
  },

  async update(docId, fields) {
    await col().doc(docId).update({ data: fields })
  },

  async remove(docId) {
    await col().doc(docId).remove()
  }
}

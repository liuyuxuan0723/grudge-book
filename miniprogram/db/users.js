// 集合：users
// 安全规则：read/write = doc._openid == auth.openid（仅自己）

function col() {
  return wx.cloud.database().collection('users')
}

module.exports = {
  // 首次启动时确保当前用户有记录，返回 _openid
  async ensureExists() {
    const { data } = await col().where({ _openid: '{openid}' }).get()
    if (data.length === 0) {
      await col().add({ data: {} })
      const { data: created } = await col().where({ _openid: '{openid}' }).get()
      return created[0]._openid
    }
    return data[0]._openid
  }
}

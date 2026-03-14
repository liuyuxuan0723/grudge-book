// 集合：subscriptions
// 安全规则：read/write = doc._openid == auth.openid（仅自己）
// 上限：每个用户最多 5 条
// 注意：remove 用软删除（update deleted:true），绕开云数据库对 .remove() 的权限检查限制

function col() {
  return wx.cloud.database().collection('subscriptions')
}

module.exports = {
  // 获取当前用户的所有订阅（排除软删除的）
  async getOwn() {
    const db = wx.cloud.database()
    const { data } = await col()
      .where({
        _openid: '{openid}',
        deleted: db.command.neq(true)
      })
      .get()
    return data
  },

  // 添加订阅（外部调用前需先检查数量上限）
  async add(subscription) {
    await col().add({
      data: {
        targetId: subscription.targetId,
        name: subscription.name,
        avatar: subscription.avatar || '',
        createdAt: new Date().toISOString(),
        deleted: false
      }
    })
  },

  // 软删除：update deleted=true，避免 .remove() 的权限问题
  async remove(docId) {
    await col().doc(docId).update({
      data: { deleted: true }
    })
  }
}


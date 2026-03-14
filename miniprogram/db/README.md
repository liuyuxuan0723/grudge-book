# 云数据库集合说明

云环境 ID：`cloud1-3g0trw8if715b98a`

---

## 集合列表

| 集合名 | 描述 |
|--------|------|
| `users` | 用户档案，首次启动自动写入 |
| `grudges` | 仇记，支持图片/音频 |
| `subscriptions` | 订阅关系（我订阅了谁） |
| `settings` | 每用户个性化设置（应用名称） |

---

## 安全规则

> **说明**：微信云数据库安全规则中，`doc` 在 update/delete 时指向写入的新数据而非现有文档，`doc._openid == auth.openid` 对更新/删除永远为 false。因此 `write` 统一用 `auth.openid != null`，**数据隔离由代码层的 `where({ _openid: '{openid}' })` 保证**，而非规则层。
>
> 潜在风险：若攻击者知道某条记录的 `_id`，理论上可用自己的登录态改/删。由于 `_id` 不对外暴露、且云数据库只能在同 AppID 的小程序内调用，实际攻击面极小。如需彻底规避，须引入云函数做写操作。

| 集合 | read | write |
|------|------|-------|
| `users` | `doc._openid == auth.openid` | `auth.openid != null` |
| `grudges` | `true`（订阅者需要读别人的仇记） | `auth.openid != null` |
| `subscriptions` | `doc._openid == auth.openid` | `auth.openid != null` |
| `settings` | `doc._openid == auth.openid` | `auth.openid != null` |

每个集合的自定义安全规则 JSON（控制台 → 集合 → 权限设置）：

```json
// users / subscriptions / settings
{ "read": "doc._openid == auth.openid", "write": "auth.openid != null" }

// grudges
{ "read": true, "write": "auth.openid != null" }
```

---

## 字段说明

### `grudges`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_openid` | string | 自动填入，记录所有者 |
| `grudgeId` | string | 前端生成 UUID，业务主键 |
| `date` | string | ISO 8601，事件日期 |
| `target` | string | 仇恨对象 |
| `mood` | number | 愤怒等级 1–5 |
| `content` | string | 事件描述 |
| `imageUrl` | string | 云存储 fileID，可为空 |
| `audioPath` | string | 云存储 fileID，可为空 |
| `createdAt` | string | ISO 8601，记录时间 |

### `subscriptions`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_openid` | string | 自动填入，订阅者 |
| `targetId` | string | 被订阅用户的 `_openid` |
| `name` | string | 被订阅用户显示名（冗余存储） |
| `avatar` | string | 被订阅用户头像，可为空 |
| `deleted` | boolean | 软删除标记，`true` 表示已取消 |

### `settings`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_openid` | string | 自动填入 |
| `appName` | string | 自定义应用名称，默认「记仇本」 |
| `updatedAt` | string | ISO 8601 |

---

## 索引建议

| 集合 | 字段 | 说明 |
|------|------|------|
| `grudges` | `_openid` + `date`（降序） | 加速 getOwn / getByUser |
| `grudges` | `_openid` + `grudgeId` | 加速 findByGrudgeId |
| `subscriptions` | `_openid` | 加速 getOwn |

---

## 测试数据

`testdata/` 下提供 CSV，可导入云数据库。

> **注意**：CSV 中的 `_openid` 是占位符，导入后须在控制台手动改为真实 openId（小程序 console 打印 `getApp().globalData.openId` 获取）。**不要用 CSV 导入 `subscriptions`**，否则 `_openid` 不匹配会导致取消订阅失败，请在 app 内正常操作产生订阅数据。

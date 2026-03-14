# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development

This is a **WeChat Mini Program** developed in WeChat DevTools. There is no build step or local server. Open the `miniprogram/` directory in WeChat DevTools to develop and preview.

Key config:
- `miniprogram/config/env.js` — cloud env ID, app ID, debug flags (`devMode`, `debugOwnerId`)

The old Go backend (Gin + GORM + SQLite) has been archived to `archived/backend/` and is no longer in use.

## Architecture

The mini program uses **WeChat Cloud Development (云开发)** directly — no custom backend. All data operations go through `wx.cloud.database()`.

### Layer Structure

```
miniprogram/
├── db/           # Cloud DB access layer (raw collection operations)
│   ├── grudges.js
│   ├── subscriptions.js  # soft-delete pattern (deleted: true)
│   ├── users.js
│   └── settings.js
├── utils/
│   └── api.js    # Business logic layer (imports db/, enforces rules like 5-sub limit)
├── config/
│   └── env.js    # Cloud env ID, WeChat app ID, debug config
└── pages/
    ├── diary/        # Main page: own grudge list + CRUD
    ├── subscriptions/ # Feed of subscribed users' grudges
    ├── viewer/        # Public read-only view (shared via link)
    └── calendar/      # Calendar view
```

Pages call `utils/api.js`; `api.js` calls `db/*.js`; db files call `wx.cloud.database()` directly.

### Cloud DB Collections

| Collection | Security Rule | Notes |
|---|---|---|
| `grudges` | read=public, write=owner | UUID `grudgeId` as business key; `_openid` auto-set by cloud |
| `subscriptions` | read/write=owner | Soft-deleted via `deleted:true` to avoid cloud `.remove()` permission issues |
| `users` | read/write=owner | Created on first launch via `ensureExists()` |
| `settings` | read/write=owner | One doc per user (upsert); stores `appName` |

### Auth & Identity

`app.js` calls `usersDB.ensureExists()` on launch → WeChat cloud auto-assigns `_openid`. All subsequent queries use `_openid: '{openid}'` (cloud-side substitution). `api.js` exposes `authApi.isLoggedIn()` which always returns `true` (cloud handles auth transparently).

### Viewer / Share Flow

`diary.js#onShareAppMessage` generates a share link with `?ownerId=<openId>&ownerName=<name>`. The `viewer` page uses `ownerId` to fetch that user's grudges via `grudgeApi.getPublic(ownerId)`. The subscribe button on viewer calls `subscriptionApi.create()`.

### Media Uploads

Images and audio are uploaded to WeChat Cloud Storage via `wx.cloud.uploadFile()` in `diary.js`. The returned `fileID` (cloud:// URL) is stored in the grudge record.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

"记仇本" (Grudge Book) is a WeChat mini-program with a Go backend for tracking personal grudges/grievances. The system consists of:

- **Frontend**: WeChat mini-program (miniprogram/)
- **Backend**: Go REST API using Gin + GORM + SQLite (backend/)

## Development Commands

### Backend (Go)

```bash
cd backend
go mod tidy                 # Install/update dependencies
go run main.go              # Start development server (http://localhost:8080)
go run scripts/seed_test_data.go  # Seed test data
```

### Frontend (WeChat Mini-Program)

- Open the project in WeChat Developer Tools
- Set project root to the repository root
- The mini-program source is in `miniprogram/` directory
- Use `npm run lint` in the root directory to run ESLint

## Architecture

### Backend Architecture

**Module Path**: `grudge-book` (see backend/go.mod)

**Key Components**:
- `main.go` - Entry point, initializes database, loads config from .env, and starts Gin server
- `config/` - Loads configuration from environment variables (.env file)
- `database/` - Database initialization and migrations (auto-migrates GORM models)
- `models/` - GORM data models (Grudge, User, Subscription, Setting)
- `controllers/` - Business logic handlers for each API endpoint
- `routes/router.go` - Defines all API routes and middleware
- `middleware/auth.go` - JWT authentication middleware
- `utils/` - WeChat API integration (wechat.go, subscribe_message.go)

**Database**: SQLite (grudge_book.db, auto-created on first run)

**Authentication Flow**:
1. Mini-program calls wx.login() to get code
2. Frontend sends code to POST /api/v1/auth/wechat
3. Backend exchanges code with WeChat API for session_key and openid
4. Backend generates JWT token and returns to frontend
5. Frontend stores token and includes in Authorization header for subsequent requests
6. middleware.AuthMiddleware validates JWT on protected routes

**API Structure**:
- All routes are under `/api/v1` prefix
- Auth routes (no authentication required): POST /api/v1/auth/wechat
- Protected routes require JWT in Authorization header: `Bearer <token>`
- User routes: GET/PUT /api/v1/user/info
- Grudge routes: CRUD operations on /api/v1/grudges
- Subscription routes: /api/v1/subscriptions (subscribe to other users' public grudges)
- Settings routes: /api/v1/settings/appname

### Frontend Architecture

**Mini-Program Structure**:
- `app.js` - Global app instance
- `app.json` - App configuration (pages, tabBar, window styles, permissions)
- `config/env.js` - Environment configuration (API base URL, WeChat App ID, template IDs)
- `utils/api.js` - Centralized API service layer with all backend endpoints
- `utils/subscribe.js` - WeChat subscription message handling
- `pages/` - Three main pages:
  - `diary/` - Main grudge list and entry creation
  - `calendar/` - Calendar view of grudges
  - `subscriptions/` - Manage subscriptions to other users

**API Layer** (`utils/api.js`):
- Handles JWT token storage in wx.getStorageSync/setStorageSync
- Automatically adds Authorization header to all requests
- Auto-handles 401 responses by clearing token
- Exports: authApi, userApi, grudgeApi, subscriptionApi, settingApi

**Authentication State**:
- Token stored in local storage with key 'auth_token'
- authApi.isLoggedIn() checks if token exists
- authApi.wechatLogin() performs WeChat login flow
- Token cleared on 401 response or explicit logout

### Data Models

**Grudge** (core entity):
- GrudgeID: Frontend-generated unique ID (string)
- Date: ISO date string (indexed)
- Target: Who/what caused the grudge (required)
- Mood: 1-5 rating (required)
- Content: Description text
- ImageURL: Optional image path
- AudioPath: Optional audio recording path
- UserID: Owner user ID (indexed)

**User**:
- OpenID: WeChat unique identifier
- Nickname, AvatarURL: Profile information

**Subscription**:
- UserID: Subscriber
- TargetID: User being subscribed to
- Name, Avatar: Display info for subscribed user

**Setting**:
- Key-value pairs for app configuration
- AppName: Customizable app name

## Important Configuration

### WeChat Integration

Both frontend and backend must use matching WeChat App credentials:

**Frontend** (`miniprogram/config/env.js`):
- wechatAppId: 'wx4197ae9caa08187a'
- apiBaseUrl: Backend API URL
- Subscription message template IDs

**Backend** (`backend/.env`):
- WECHAT_APP_ID: Must match frontend
- WECHAT_APP_SECRET: From WeChat developer console
- JWT_SECRET: For token generation (MUST change in production)
- WECHAT_TMPL_*: Subscription message template IDs

### CORS Configuration

Backend uses CORS middleware defined in routes/router.go
- Default allows all origins (CORS_ORIGINS=*)
- Restrict in production by setting CORS_ORIGINS in .env

## Module Import Paths

When adding new Go files in the backend, use the module path `grudge-book/` prefix:
```go
import (
    "grudge-book/config"
    "grudge-book/models"
    "grudge-book/controllers"
)
```

## Database Schema

GORM auto-migrates models on startup (see database/database.go). To add new fields:
1. Update the model struct in models/
2. Restart the server - GORM will auto-migrate

SQLite database file: `backend/grudge_book.db`

## WeChat Mini-Program Specific

- Uses WeChat's custom component system and APIs (wx.*)
- Pages defined in `app.json` pages array
- TabBar navigation with 3 tabs (diary, calendar, subscriptions)
- Requires permissions: scope.record (audio recording), scope.writePhotosAlbum (save images)
- Project configured in `project.config.json` (appid, miniprogram root, etc.)

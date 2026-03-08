# 记仇本后端 API

基于 Gin + GORM + SQLite 的轻量级后端服务。

## 快速启动

### 1. 安装依赖

```bash
cd backend
go mod tidy
```

### 2. 配置环境变量

编辑 `.env` 文件配置服务器参数（已有默认配置）。

### 3. 运行服务

```bash
go run main.go
```

服务将在 `http://localhost:8080` 启动。

## API 接口

### 健康检查
- `GET /api/v1/health`

### 记仇记录
- `GET /api/v1/grudges` - 获取所有记录
- `POST /api/v1/grudges` - 创建新记录
- `GET /api/v1/grudges/:id` - 获取单条记录
- `PUT /api/v1/grudges/:id` - 更新记录
- `DELETE /api/v1/grudges/:id` - 删除记录

### 订阅管理
- `GET /api/v1/subscriptions` - 获取订阅列表
- `POST /api/v1/subscriptions` - 添加订阅
- `DELETE /api/v1/subscriptions/:id` - 取消订阅

### 应用设置
- `GET /api/v1/settings/appname` - 获取应用名称
- `PUT /api/v1/settings/appname` - 更新应用名称

## 项目结构

```
backend/
├── main.go              # 入口文件
├── config/              # 配置加载
├── database/            # 数据库初始化
├── models/              # 数据模型
├── controllers/         # 业务逻辑
├── routes/              # 路由定义
├── .env                 # 环境配置
└── grudge_book.db       # SQLite 数据库（自动生成）
```

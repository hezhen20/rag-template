# DocMind

DocMind 是一个本地知识库问答系统。用户可以上传文档，系统会对文档进行切片、向量化和检索，并结合大模型生成回答。项目适合作为 RAG、知识库问答、企业内部文档助手等场景的学习和二次开发基础。

## 功能概览

- 用户登录、注册、个人信息管理
- 管理员用户管理
- 知识库文档上传、列表、更新、删除
- 文档切片与知识片段管理
- 基于知识库的问答对话
- AI 参数配置管理
- MCP 工具注册与管理
- 数据看板与统计页面

## 技术栈

前端：

- Vue 3
- Vite
- TypeScript
- Element Plus
- Pinia
- ECharts

后端：

- Node.js
- Express
- TypeScript
- TypeORM
- MySQL
- Redis
- MinIO
- Milvus
- LangChain

## 项目结构

```text
.
+-- backend/            # 后端项目
+-- fe/                 # 前端项目
+-- sql/                # 数据库初始化 SQL
+-- README.md
```

## 环境要求

- Node.js `20.19+` 或 `22.12+`
- npm
- Docker Desktop
- 可选：Ollama 和 `bge-m3` 模型，用于本地 embedding
- 可选：DeepSeek API Key，用于在线大模型调用

## 本地启动

### 1. 启动后端依赖服务

进入后端目录：

```powershell
cd backend
```

安装依赖并复制环境变量：

```powershell
npm install
Copy-Item .env.example .env
```

如果需要调用 DeepSeek，在 `backend/.env` 中填写：

```env
DEEPSEEK_API_KEY=你的 Key
```

启动 MySQL、Redis、MinIO、etcd、Milvus：

```powershell
docker compose -f docker-compose.dev.yml up -d
docker compose -f docker-compose.dev.yml ps
```

### 2. 初始化数据库

```powershell
npm run db:init
```

该命令会导入 `sql/1.sql`，创建表结构并写入基础数据。这个脚本已经包含用户手机号字段，不需要再额外执行其他补充 SQL。

默认账号：

| 用户名 | 密码 | 角色 |
| --- | --- | --- |
| `admin` | `666666` | 管理员 |
| `simon` | `666666` | 普通用户 |

### 3. 启动后端

```powershell
npm run dev
```

后端健康检查：

```text
http://localhost:3011/api/health
```

### 4. 启动前端

另开一个终端：

```powershell
cd fe
npm install
npm run dev
```

浏览器访问：

```text
http://localhost:5173
```

## 服务端口

| 服务 | 地址 |
| --- | --- |
| 前端 | `http://localhost:5173` |
| 后端 API | `http://localhost:3011/api` |
| MySQL | `127.0.0.1:3307` |
| Redis | `127.0.0.1:6379` |
| MinIO API | `http://localhost:9100` |
| MinIO 控制台 | `http://localhost:9101` |
| Milvus gRPC | `127.0.0.1:19530` |
| Milvus HTTP | `http://localhost:9091` |

## 常用命令

后端：

```powershell
cd backend
npm run dev
npm run type-check
npm run build
npm run db:init
```

前端：

```powershell
cd fe
npm run dev
npm run type-check
npm run build
```

Docker 服务：

```powershell
cd backend
docker compose -f docker-compose.dev.yml up -d
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml down
```

注意：`docker compose down -v` 会删除本地数据卷，包括 MySQL、MinIO、Milvus 的数据。

## SQL 文件

- `sql/1.sql`：完整初始化脚本，包含表结构、默认用户和基础配置。
- `sql/schema.sql`：仅包含表结构，主要用于开发参考。

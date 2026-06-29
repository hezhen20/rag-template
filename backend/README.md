# DocMind 后端

这里是 DocMind 的后端服务，负责用户、知识库、问答、AI 配置、MCP 工具等接口。

## 技术栈

- Node.js + Express
- TypeScript
- TypeORM + MySQL
- Redis
- MinIO
- Milvus + etcd
- LangChain

## 启动步骤

从项目根目录进入后端：

```powershell
cd backend
npm install
Copy-Item .env.example .env
docker compose -f docker-compose.dev.yml up -d
npm run db:init
npm run dev
```

后端默认监听：

```text
http://localhost:3011
```

健康检查：

```text
http://localhost:3011/api/health
```

## 数据库

SQL 文件在项目根目录的 `sql/` 文件夹中：

- `sql/1.sql`：完整初始化脚本，包含表结构、默认用户和基础配置。
- `sql/schema.sql`：仅包含表结构，主要用于开发参考。

`npm run db:init` 会通过 `docmind-mysql` Docker 容器导入 `../sql/1.sql`。该脚本会删除并重建其中定义的表，适合首次本地搭建或重置开发数据库。

默认账号：

| 用户名 | 密码 | 角色 |
| --- | --- | --- |
| `admin` | `666666` | `admin` |
| `simon` | `666666` | `user` |

## 环境变量

复制 `.env.example` 为 `.env`，再按需填写 `DEEPSEEK_API_KEY` 等供应商密钥。

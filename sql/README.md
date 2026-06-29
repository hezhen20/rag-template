# SQL 文件说明

- `1.sql`：完整本地初始化脚本，包含表结构、默认用户和基础配置。新人首次启动项目时执行 `npm run db:init` 即可导入该文件。
- `schema.sql`：仅包含表结构，主要用于开发参考。

默认初始化命令需要在 `backend/` 目录执行：

```powershell
npm run db:init
```

默认账号：

| 用户名 | 密码 | 角色 |
| --- | --- | --- |
| `admin` | `666666` | `admin` |
| `simon` | `666666` | `user` |

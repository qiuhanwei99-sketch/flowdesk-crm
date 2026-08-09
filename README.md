# FlowDesk CRM

一个面向作品集展示的 B2B 销售客户关系管理系统，使用 React + Supabase 构建。

> 当前阶段：前端交互原型。下一阶段接入 Supabase Auth、Postgres 和 RLS。

## 当前可体验内容

- 销售工作台与经营指标概览
- 客户公司、联系人、销售管道和跟进任务入口
- 商机看板与销售阶段切换
- 新建商机交互流程
- 响应式布局与中文 CRM 视觉界面

## 目标功能

- 游客演示和邮箱账号登录
- 每个用户独立的客户、联系人、商机、活动和任务数据
- Supabase Row Level Security 数据隔离
- 一键导入和重置演示数据
- GitHub Actions 检查与 Vercel 在线部署

## 连接 Supabase

1. 在 Supabase Dashboard 创建 Free 项目。
2. 在 Authentication → Providers 中启用 Anonymous sign-ins 和 Email provider。
3. 在 Authentication → URL Configuration 中加入 `http://localhost:5173` 和 `http://127.0.0.1:5173`。
4. 在项目的 API 设置中复制 Project URL 和 Publishable key，写入项目根目录的 `.env.local`：

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

5. 打开 `supabase/migrations/202608090001_initial_flowdesk_schema.sql`，完整复制到 Supabase SQL Editor 后点击 Run。

本机当前没有可用的 Supabase Windows CLI 二进制，因此第一版使用 SQL Editor 执行迁移；SQL 文件仍保存在仓库中，作为唯一可审查的数据库变更来源。不要复制或提交 `service_role` 密钥。

## Local development

```bash
npm.cmd install
npm.cmd run dev
```

Windows PowerShell 环境请使用 `npm.cmd`，避免执行策略拦截 `npm.ps1`。

```bash
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:run
npm.cmd run build
```

## Current status

The dashboard shell and authentication boundary are implemented. The next milestone connects companies, contacts, deals, activities, and tasks to the migrated Supabase tables and adds one-click demo data seeding.

## 当前状态

当前已完成工作台视觉壳层和认证边界。下一阶段会把客户公司、联系人、商机、跟进活动和任务接入迁移后的 Supabase 表，并实现一键导入演示数据。

## License

MIT

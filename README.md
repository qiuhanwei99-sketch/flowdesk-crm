# FlowDesk CRM

一个面向作品集展示的 B2B 销售客户关系管理系统，使用 React + Supabase 构建。

> 当前阶段：Supabase 驱动的可用 CRM 原型，已接入 Auth、Postgres 与 RLS。

[在线体验 Demo](https://flowdesk-crm-nine.vercel.app/) · [安全与 RLS](docs/security.md) · [部署说明](docs/deployment.md)

[![GitHub stars](https://img.shields.io/github/stars/qiuhanwei99-sketch/flowdesk-crm?style=flat&label=Stars)](https://github.com/qiuhanwei99-sketch/flowdesk-crm/stargazers)
[![GitHub Actions](https://github.com/qiuhanwei99-sketch/flowdesk-crm/actions/workflows/ci.yml/badge.svg)](https://github.com/qiuhanwei99-sketch/flowdesk-crm/actions/workflows/ci.yml)

如果这个项目对你的 React、Supabase 或 CRM 学习有帮助，欢迎给仓库一个 Star；它会鼓励我持续完善这个作品集项目。

## 当前可体验内容

- 匿名演示和邮箱账号登录
- 销售工作台与实时经营指标概览
- 客户公司、联系人、商机和跟进任务的基础 CRUD
- 商机阶段持久化与任务完成状态切换
- 当前用户独立的演示数据空间
- 可直接访问的 [Vercel 在线 Demo](https://flowdesk-crm-nine.vercel.app/)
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

## 发布到 GitHub 和 Vercel

项目已包含 GitHub Actions 的持续检查和 Vercel 的 Vite 构建配置。完整的发布、环境变量、Supabase 回调地址和免费套餐注意事项见 [docs/deployment.md](docs/deployment.md)。

部署时只配置以下浏览器可用变量：

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

不要在 GitHub、Vercel 或前端代码中加入 `service_role` 密钥。Supabase Free 项目长时间未使用可能暂停，首次访问恢复时会较慢。

```bash
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:run
npm.cmd run build
npm.cmd run verify:rls
```

## 当前状态

当前已完成认证、演示数据导入、商机看板、客户公司、联系人和任务工作流。请在提交或部署前执行 `npm.cmd run verify:rls`，确认两个匿名身份之间的数据隔离仍然有效。详细说明见 [docs/security.md](docs/security.md)。

## License

MIT

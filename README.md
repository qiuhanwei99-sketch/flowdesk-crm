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

## 本地运行

```bash
npm.cmd install
npm.cmd run dev
```

Windows PowerShell 环境请使用 `npm.cmd`，避免执行策略拦截 `npm.ps1`。

## License

MIT

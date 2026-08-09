import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  ClipboardCheck,
  ContactRound,
  Filter,
  LayoutDashboard,
  LogIn,
  Menu,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Target,
  TrendingUp,
  UsersRound,
  X,
} from 'lucide-react'
import { AuthPage } from './features/auth/AuthPage'
import { useAuth } from './features/auth/auth-context'
import { AuthProvider } from './features/auth/AuthProvider'
import { createCompany, createContact, createDeal, createTask, deleteCompany, deleteContact, deleteTask, toggleTaskStatus, updateCompany, updateContact, updateDealStage } from './features/crm/api'
import { crmStages, stageLabels, type CompanyInput, type ContactInput, type CrmCompany, type CrmContact, type CrmDeal, type CrmStage, type CrmTask, type CrmWorkspaceData, type TaskInput } from './features/crm/types'
import { useCrmWorkspace } from './features/crm/useCrmWorkspace'
import './App.css'

type ViewKey = 'dashboard' | 'companies' | 'contacts' | 'deals' | 'tasks'
type NewDealInput = { title: string; companyId: string; value: number; stage: CrmStage }

const navItems: Array<{ key: ViewKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'dashboard', label: '工作台', icon: LayoutDashboard },
  { key: 'companies', label: '客户公司', icon: Building2 },
  { key: 'contacts', label: '联系人', icon: ContactRound },
  { key: 'deals', label: '销售管道', icon: Target },
  { key: 'tasks', label: '跟进任务', icon: ClipboardCheck },
]

const previewWorkspace: CrmWorkspaceData = {
  displayName: '林然',
  companies: [
    { id: 'preview-yuanshan', name: '远山科技', industry: '企业软件', website: null, phone: null, email: null, status: 'customer' },
    { id: 'preview-mumian', name: '木棉零售', industry: '零售连锁', website: null, phone: null, email: null, status: 'prospect' },
    { id: 'preview-xinghe', name: '星河教育', industry: '教育服务', website: null, phone: null, email: null, status: 'prospect' },
    { id: 'preview-qinghe', name: '青禾物流', industry: '物流运输', website: null, phone: null, email: null, status: 'lead' },
  ],
  contacts: [
    { id: 'preview-contact-1', fullName: '沈知远', jobTitle: '运营总监', email: 'shenzhiyuan@example.com', phone: '13800001001', companyId: 'preview-yuanshan', company: '远山科技', isPrimary: true },
    { id: 'preview-contact-2', fullName: '陈思远', jobTitle: '客户体验负责人', email: 'chensiyuan@example.com', phone: '13800001002', companyId: 'preview-mumian', company: '木棉零售', isPrimary: true },
  ],
  deals: [
    { id: 'preview-1', title: '年度 CRM 订阅项目', companyId: 'preview-yuanshan', company: '远山科技', value: 128000, stage: 'negotiation', probability: 80, expectedCloseDate: null },
    { id: 'preview-2', title: '客户服务流程升级', companyId: 'preview-mumian', company: '木棉零售', value: 86000, stage: 'proposal', probability: 60, expectedCloseDate: null },
    { id: 'preview-3', title: '销售团队数据看板', companyId: 'preview-xinghe', company: '星河教育', value: 52000, stage: 'qualified', probability: 30, expectedCloseDate: null },
    { id: 'preview-4', title: '跨区域客户管理试点', companyId: 'preview-qinghe', company: '青禾物流', value: 36000, stage: 'new', probability: 10, expectedCloseDate: null },
  ],
  activities: [],
  tasks: [],
}

const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 })

function formatDate(value: string | null) {
  if (!value) return '待安排'
  return new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(new Date(value))
}

function relativeTime(value: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000))
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  return `${Math.round(hours / 24)} 天前`
}

function toneForStage(stage: CrmStage) {
  if (stage === 'negotiation' || stage === 'won') return 'purple'
  if (stage === 'proposal') return 'orange'
  if (stage === 'qualified') return 'blue'
  return 'green'
}

export function FlowDeskShell({
  workspace = previewWorkspace,
  onMoveDeal,
  onCreateDeal,
  onSignOut,
  onCreateCompany,
  onUpdateCompany,
  onDeleteCompany,
  onCreateContact,
  onUpdateContact,
  onDeleteContact,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
}: {
  workspace?: CrmWorkspaceData
  onMoveDeal?: (dealId: string, stage: CrmStage) => Promise<void>
  onCreateDeal?: (input: NewDealInput) => Promise<void>
  onSignOut?: () => Promise<void>
  onCreateCompany?: (input: CompanyInput) => Promise<void>
  onUpdateCompany?: (companyId: string, input: CompanyInput) => Promise<void>
  onDeleteCompany?: (companyId: string) => Promise<void>
  onCreateContact?: (input: ContactInput) => Promise<void>
  onUpdateContact?: (contactId: string, input: ContactInput) => Promise<void>
  onDeleteContact?: (contactId: string) => Promise<void>
  onCreateTask?: (input: TaskInput) => Promise<void>
  onToggleTask?: (taskId: string, completed: boolean) => Promise<void>
  onDeleteTask?: (taskId: string) => Promise<void>
}) {
  const [activeView, setActiveView] = useState<ViewKey>('dashboard')
  const [previewDeals, setPreviewDeals] = useState<CrmDeal[]>([])
  const [previewStages, setPreviewStages] = useState<Record<string, CrmStage>>({})
  const [search, setSearch] = useState('')
  const [showNewDeal, setShowNewDeal] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [saveError, setSaveError] = useState('')

  const deals = useMemo(() => [
    ...workspace.deals.map((deal) => ({ ...deal, stage: previewStages[deal.id] ?? deal.stage })),
    ...previewDeals,
  ], [previewDeals, previewStages, workspace.deals])

  const filteredDeals = useMemo(
    () => deals.filter((deal) => `${deal.title}${deal.company}`.toLowerCase().includes(search.toLowerCase())),
    [deals, search],
  )

  const moveDeal = async (dealId: string, stage: CrmStage) => {
    setSaveError('')
    try {
      if (onMoveDeal) await onMoveDeal(dealId, stage)
      else setPreviewStages((current) => ({ ...current, [dealId]: stage }))
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '阶段保存失败，请重试。')
    }
  }

  const createNewDeal = async (input: NewDealInput) => {
    setSaveError('')
    try {
      if (onCreateDeal) {
        await onCreateDeal(input)
      } else {
        const company = workspace.companies.find((item) => item.id === input.companyId)
        setPreviewDeals((current) => [...current, {
          id: `preview-${Date.now()}`,
          title: input.title,
          companyId: input.companyId,
          company: company?.name ?? '未命名客户',
          value: input.value,
          stage: input.stage,
          probability: 10,
          expectedCloseDate: null,
        }])
      }
      setShowNewDeal(false)
      setActiveView('deals')
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '商机创建失败，请重试。')
      throw error
    }
  }

  const activeLabel = navItems.find((item) => item.key === activeView)?.label ?? '工作台'
  const openTaskCount = workspace.tasks.filter((task) => task.status === 'open').length
  const avatar = workspace.displayName.slice(0, 1)

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup"><div className="brand-mark"><Sparkles size={18} strokeWidth={2.4} /></div><div><strong>FlowDesk</strong><span>CRM workspace</span></div><button className="icon-button sidebar-close" aria-label="关闭菜单" onClick={() => setMobileNavOpen(false)}><X size={18} /></button></div>
        <div className="workspace-switcher"><div className="workspace-avatar">FD</div><div><span>我的销售团队</span><small>个人工作区</small></div><ChevronDown size={15} /></div>
        <nav className="primary-nav" aria-label="主导航"><span className="nav-caption">工作区</span>{navItems.map(({ key, label, icon: Icon }) => <button key={key} className={`nav-item ${activeView === key ? 'active' : ''}`} onClick={() => { setActiveView(key); setMobileNavOpen(false) }}><Icon size={18} /><span>{label}</span>{key === 'tasks' && openTaskCount > 0 && <em>{openTaskCount}</em>}</button>)}<span className="nav-caption nav-caption-spaced">分析</span><button className="nav-item" onClick={() => setActiveView('dashboard')}><BarChart3 size={18} /><span>销售报表</span></button></nav>
        <div className="sidebar-footer"><div className="trial-card"><div className="trial-icon"><TrendingUp size={16} /></div><strong>本月进度</strong><span>已完成目标的 68%</span><div className="progress-track"><div className="progress-value" /></div></div><button className="nav-item"><Settings2 size={18} /><span>工作区设置</span></button><div className="user-row"><div className="user-avatar">{avatar}</div><div><strong>{workspace.displayName}</strong><span>管理员</span></div><button className="icon-button" aria-label="退出登录" onClick={() => { void onSignOut?.() }}><LogIn size={16} /></button></div></div>
      </aside>
      {mobileNavOpen && <button className="mobile-overlay" aria-label="关闭菜单" onClick={() => setMobileNavOpen(false)} />}
      <main className="main-content"><header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" aria-label="打开菜单" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>工作区</span><span>/</span><strong>{activeLabel}</strong></div></div><div className="topbar-actions"><label className="search-box"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索客户、商机..." /></label><button className="icon-button notification-button" aria-label="通知"><Bell size={18} /><i /></button><div className="topbar-avatar">{avatar}</div></div></header>
        <div className="page-content">
          {saveError && <p className="workspace-feedback" role="alert">{saveError}</p>}
          {activeView === 'dashboard' && <Dashboard onNewDeal={() => setShowNewDeal(true)} deals={deals} activities={workspace.activities} tasks={workspace.tasks} companyCount={workspace.companies.length} displayName={workspace.displayName} />}
          {activeView === 'companies' && <CompaniesView companies={workspace.companies} onCreate={onCreateCompany} onUpdate={onUpdateCompany} onDelete={onDeleteCompany} />}
          {activeView === 'contacts' && <ContactsView contacts={workspace.contacts} companies={workspace.companies} onCreate={onCreateContact} onUpdate={onUpdateContact} onDelete={onDeleteContact} />}
          {activeView === 'deals' && <DealsView deals={filteredDeals} onMove={moveDeal} onNewDeal={() => setShowNewDeal(true)} />}
          {activeView === 'tasks' && <TasksView tasks={workspace.tasks} companies={workspace.companies} onCreate={onCreateTask} onToggle={onToggleTask} onDelete={onDeleteTask} />}
        </div>
      </main>
      {showNewDeal && <NewDealModal companies={workspace.companies} onClose={() => setShowNewDeal(false)} onCreate={createNewDeal} />}
    </div>
  )
}

function Dashboard({ onNewDeal, deals, activities, tasks, companyCount, displayName }: { onNewDeal: () => void; deals: CrmDeal[]; activities: CrmWorkspaceData['activities']; tasks: CrmWorkspaceData['tasks']; companyCount: number; displayName: string }) {
  const [renderedAt] = useState(() => Date.now())
  const openDeals = deals.filter((deal) => !['won', 'lost'].includes(deal.stage))
  const pipelineValue = openDeals.reduce((sum, deal) => sum + deal.value, 0)
  const weightedValue = openDeals.reduce((sum, deal) => sum + (deal.value * deal.probability / 100), 0)
  const overdueTasks = tasks.filter((task) => task.status === 'open' && task.dueAt && new Date(task.dueAt).getTime() < renderedAt).length
  const maxStageValue = Math.max(...crmStages.map((stage) => deals.filter((deal) => deal.stage === stage).reduce((sum, deal) => sum + deal.value, 0)), 1)
  const activityTypeLabel = { call: '电话跟进', email: '发送邮件', meeting: '完成会议', note: '记录备注' }

  return <>
    <section className="page-heading"><div><p className="eyebrow">销售工作台</p><h1>早上好，{displayName} <span>👋</span></h1><p className="muted">以下数据仅来自你的个人工作区。</p></div><button className="primary-button" onClick={onNewDeal}><Plus size={17} /> 新建商机</button></section>
    <section className="metric-grid"><MetricCard label="销售管道金额" value={currency.format(pipelineValue)} change={`${openDeals.length} 个开放商机`} icon={<CircleDollarSign size={19} />} tone="purple" note="不含赢单和已丢单" /><MetricCard label="预计成交金额" value={currency.format(weightedValue)} change="按阶段概率计算" icon={<TrendingUp size={19} />} tone="blue" note="加权预测" /><MetricCard label="客户公司" value={String(companyCount)} change="演示数据已导入" icon={<UsersRound size={19} />} tone="orange" note="当前工作区" /><MetricCard label="待跟进任务" value={String(tasks.filter((task) => task.status === 'open').length)} change={overdueTasks > 0 ? `${overdueTasks} 项逾期` : '暂无逾期'} icon={<CalendarClock size={19} />} tone="green" note="需要关注" negative={overdueTasks > 0} /></section>
    <section className="dashboard-grid"><div className="panel pipeline-panel"><div className="panel-heading"><div><h2>销售管道</h2><p>按商机金额统计阶段分布</p></div></div><div className="pipeline-bars">{crmStages.map((stage) => { const amount = deals.filter((deal) => deal.stage === stage).reduce((sum, deal) => sum + deal.value, 0); return <div className="bar-row" key={stage}><div className="bar-label"><span>{stageLabels[stage]}</span><strong>{currency.format(amount)}</strong></div><div className="bar-track"><div className={`bar-fill bar-${toneForStage(stage)}`} style={{ width: `${Math.round(amount / maxStageValue * 100)}%` }} /></div></div> })}</div><div className="pipeline-summary"><div><span>开放商机</span><strong>{openDeals.length}</strong></div><div><span>客户公司</span><strong>{companyCount}</strong></div><div><span>加权预测</span><strong className="positive">{currency.format(weightedValue)}</strong></div></div></div><div className="panel activity-panel"><div className="panel-heading"><div><h2>近期动态</h2><p>当前工作区的跟进记录</p></div><button className="icon-button" aria-label="筛选动态"><Filter size={16} /></button></div><div className="activity-list">{activities.length > 0 ? activities.map((activity) => <Activity key={activity.id} initials={activity.type === 'meeting' ? '会' : activity.type === 'email' ? '邮' : activity.type === 'call' ? '电' : '记'} tone={activity.type === 'meeting' ? 'purple' : activity.type === 'email' ? 'orange' : activity.type === 'call' ? 'blue' : 'green'} title={activityTypeLabel[activity.type]} detail={activity.company ? `${activity.company} · ${activity.subject}` : activity.subject} time={relativeTime(activity.occurredAt)} />) : <p className="muted">暂无跟进活动</p>}</div></div></section>
    <section className="panel deals-panel"><div className="panel-heading"><div><h2>重点商机</h2><p>需要近期关注的销售机会</p></div></div><div className="deal-table"><div className="table-header"><span>商机名称</span><span>客户公司</span><span>阶段</span><span>金额</span><span>预计成交</span></div>{deals.slice(0, 3).map((deal) => <div className="table-row" key={deal.id}><div className="deal-name"><span className={`deal-dot ${toneForStage(deal.stage)}`} /><strong>{deal.title}</strong></div><span className="company-name">{deal.company}</span><StageBadge stage={deal.stage} /><strong className="deal-value">{currency.format(deal.value)}</strong><span className="due-date">{formatDate(deal.expectedCloseDate)}</span></div>)}</div></section>
  </>
}

function MetricCard({ label, value, change, icon, tone, note, negative = false }: { label: string; value: string; change: string; icon: React.ReactNode; tone: string; note: string; negative?: boolean }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div className="metric-copy"><span>{label}</span><strong>{value}</strong><small className={negative ? 'warning' : 'positive'}>{change} <em>{note}</em></small></div></div>
}

function Activity({ initials, tone, title, detail, time }: { initials: string; tone: string; title: string; detail: string; time: string }) {
  return <div className="activity-item"><div className={`activity-avatar ${tone}`}>{initials}</div><div><strong>{title}</strong><span>{detail}</span></div><time>{time}</time></div>
}

function StageBadge({ stage }: { stage: CrmStage }) {
  const tone = toneForStage(stage)
  return <span className={`stage-badge ${tone}`}><i />{stageLabels[stage]}</span>
}

function DealsView({ deals, onMove, onNewDeal }: { deals: CrmDeal[]; onMove: (id: string, stage: CrmStage) => Promise<void>; onNewDeal: () => void }) {
  return <><section className="page-heading compact"><div><p className="eyebrow">销售管理</p><h1>销售管道</h1><p className="muted">选择商机阶段会立即保存到当前工作区。</p></div><button className="primary-button" onClick={onNewDeal}><Plus size={17} /> 新建商机</button></section><div className="view-toolbar"><div className="view-tabs"><button className="selected">看板视图</button></div><button className="secondary-button"><Filter size={16} /> 筛选</button></div><div className="kanban-board">{crmStages.map((stage) => <div className="kanban-column" key={stage}><div className="kanban-heading"><span><i className={`column-dot ${toneForStage(stage)}`} />{stageLabels[stage]}</span><em>{deals.filter((deal) => deal.stage === stage).length}</em></div>{deals.filter((deal) => deal.stage === stage).map((deal) => <article className="deal-card" key={deal.id}><div className="deal-card-top"><span className={`deal-dot ${toneForStage(deal.stage)}`} /></div><h3>{deal.title}</h3><p>{deal.company}</p><strong>{currency.format(deal.value)}</strong><div className="deal-card-footer"><span>概率 {deal.probability}% · {formatDate(deal.expectedCloseDate)}</span><select value={deal.stage} aria-label={`移动${deal.title}`} onChange={(event) => { void onMove(deal.id, event.target.value as CrmStage) }}>{crmStages.map((option) => <option key={option} value={option}>{stageLabels[option]}</option>)}</select></div></article>)}</div>)}</div></>
}

const taskSchema = z.object({
  title: z.string().trim().min(2, '任务名称至少需要 2 个字符'),
  companyId: z.string(),
  dueAt: z.string(),
  priority: z.enum(['low', 'normal', 'high']),
})

function TasksView({ tasks, companies, onCreate, onToggle, onDelete }: { tasks: CrmTask[]; companies: CrmCompany[]; onCreate?: (input: TaskInput) => Promise<void>; onToggle?: (id: string, completed: boolean) => Promise<void>; onDelete?: (id: string) => Promise<void> }) {
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<CrmTask | null>(null)
  const [error, setError] = useState('')
  const toggle = async (task: CrmTask) => { setError(''); try { await onToggle?.(task.id, task.status !== 'completed') } catch (toggleError) { setError(toggleError instanceof Error ? toggleError.message : '任务状态更新失败，请重试。') } }
  const deleteItem = async () => { if (!deleting) return; setError(''); try { await onDelete?.(deleting.id); setDeleting(null) } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : '删除任务失败，请重试。') } }
  const completion = tasks.length ? Math.round(tasks.filter((task) => task.status === 'completed').length / tasks.length * 100) : 0
  return <><section className="page-heading compact"><div><p className="eyebrow">销售执行</p><h1>跟进任务</h1><p className="muted">按照截止时间排序，可直接标记完成。</p></div><button className="primary-button" onClick={() => setCreating(true)}><Plus size={17} /> 新建任务</button></section>{error && <p className="workspace-feedback" role="alert">{error}</p>}<div className="task-layout"><div className="panel task-panel"><div className="panel-heading"><div><h2>我的任务</h2><p>来自当前工作区</p></div></div><div className="task-list">{tasks.map((task) => <div className={`task-item ${task.status === 'completed' ? 'completed' : ''}`} key={task.id}><button className="check-button" aria-label={`${task.status === 'completed' ? '重新打开' : '完成'}${task.title}`} onClick={() => { void toggle(task) }}>{task.status === 'completed' ? <CheckCircle2 size={21} /> : <span />}</button><div><strong>{task.title}</strong><span>{task.company ?? '未关联客户'}</span></div><div className="task-meta"><span className={task.priority === 'high' ? 'priority-high' : ''}>{task.priority === 'high' ? '高优先级' : task.priority === 'low' ? '低优先级' : '普通'}</span><time>{formatDate(task.dueAt)}</time><button className="text-button" onClick={() => setDeleting(task)}>删除</button></div></div>)}{tasks.length === 0 && <p className="muted">暂无任务</p>}</div></div><div className="panel task-side-panel"><div className="task-side-icon"><CalendarClock size={22} /></div><h2>保持跟进节奏</h2><p>每天完成 3 个高价值跟进动作，销售机会更容易持续向前。</p><div className="mini-stat"><span>任务完成率</span><strong>{completion}%</strong></div><div className="progress-track"><div className="progress-value" style={{ width: `${completion}%` }} /></div></div></div>{creating && <TaskModal companies={companies} onClose={() => setCreating(false)} onSubmit={async (input) => { await onCreate?.(input); setCreating(false) }} />}{deleting && <ConfirmDeleteDialog title="删除任务" description={`确定删除任务“${deleting.title}”吗？此操作不可撤销。`} onClose={() => setDeleting(null)} onConfirm={deleteItem} />}</>
}

function TaskModal({ companies, onClose, onSubmit }: { companies: CrmCompany[]; onClose: () => void; onSubmit: (input: TaskInput) => Promise<void> }) {
  const [pending, setPending] = useState(false)
  const form = useForm<TaskInput>({ resolver: zodResolver(taskSchema), defaultValues: { title: '', companyId: '', dueAt: '', priority: 'normal' } })
  const submit = form.handleSubmit(async (input) => { setPending(true); try { await onSubmit(input) } catch (error) { form.setError('root', { message: error instanceof Error ? error.message : '保存失败，请重试。' }) } finally { setPending(false) } })
  return <CrudModal title="新建任务" onClose={onClose}><form onSubmit={submit}><div className="form-grid"><label>任务名称<input {...form.register('title')} placeholder="例如：跟进客户报价反馈" /></label><label>关联客户<select {...form.register('companyId')}><option value="">暂不关联</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label><label>截止日期<input type="date" {...form.register('dueAt')} /></label><label>优先级<select {...form.register('priority')}><option value="high">高优先级</option><option value="normal">普通</option><option value="low">低优先级</option></select></label></div><FormErrors message={form.formState.errors.title?.message ?? form.formState.errors.root?.message} /><ModalActions pending={pending} onClose={onClose} label="保存任务" /></form></CrudModal>
}

const companySchema = z.object({
  name: z.string().trim().min(2, '客户公司名称至少需要 2 个字符'),
  industry: z.string(),
  website: z.string(),
  phone: z.string(),
  email: z.string().trim().refine((value) => !value || z.email().safeParse(value).success, '请输入正确的邮箱地址'),
  status: z.enum(['lead', 'prospect', 'customer', 'inactive']),
})

const contactSchema = z.object({
  fullName: z.string().trim().min(2, '联系人姓名至少需要 2 个字符'),
  jobTitle: z.string(),
  email: z.string().trim().refine((value) => !value || z.email().safeParse(value).success, '请输入正确的邮箱地址'),
  phone: z.string(),
  companyId: z.string(),
  isPrimary: z.boolean(),
})

const companyStatusLabels = { lead: '线索', prospect: '意向客户', customer: '正式客户', inactive: '已停用' } as const

function CompaniesView({ companies, onCreate, onUpdate, onDelete }: { companies: CrmCompany[]; onCreate?: (input: CompanyInput) => Promise<void>; onUpdate?: (id: string, input: CompanyInput) => Promise<void>; onDelete?: (id: string) => Promise<void> }) {
  const [editing, setEditing] = useState<CrmCompany | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CrmCompany | null>(null)
  const [error, setError] = useState('')
  const deleteItem = async () => { if (!deleting) return; setError(''); try { await onDelete?.(deleting.id); setDeleting(null) } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : '删除客户公司失败，请重试。') } }
  return <><section className="page-heading compact"><div><p className="eyebrow">客户管理</p><h1>客户公司</h1><p className="muted">管理客户资料与合作阶段，共 {companies.length} 家。</p></div><button className="primary-button" onClick={() => setEditing('new')}><Plus size={17} /> 新建客户</button></section>{error && <p className="workspace-feedback" role="alert">{error}</p>}<div className="panel deals-panel"><div className="deal-table"><div className="table-header"><span>客户公司</span><span>行业</span><span>状态</span><span>联系方式</span><span>操作</span></div>{companies.map((company) => <div className="table-row" key={company.id}><strong className="deal-value">{company.name}</strong><span>{company.industry ?? '未填写'}</span><span className="stage-badge blue"><i />{companyStatusLabels[company.status]}</span><span>{company.phone ?? company.email ?? '未填写'}</span><span><button className="text-button" onClick={() => setEditing(company)}>编辑</button><button className="text-button" onClick={() => setDeleting(company)}>删除</button></span></div>)}{companies.length === 0 && <p className="muted">还没有客户公司，先新建一条记录吧。</p>}</div></div>{editing && <CompanyModal company={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSubmit={async (input) => { if (editing === 'new') await onCreate?.(input); else await onUpdate?.(editing.id, input); setEditing(null) }} />}{deleting && <ConfirmDeleteDialog title="删除客户公司" description={`删除“${deleting.name}”会同时删除其联系人和关联商机。此操作不可撤销。`} onClose={() => setDeleting(null)} onConfirm={deleteItem} />}</>
}

function ContactsView({ contacts, companies, onCreate, onUpdate, onDelete }: { contacts: CrmContact[]; companies: CrmCompany[]; onCreate?: (input: ContactInput) => Promise<void>; onUpdate?: (id: string, input: ContactInput) => Promise<void>; onDelete?: (id: string) => Promise<void> }) {
  const [editing, setEditing] = useState<CrmContact | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CrmContact | null>(null)
  const [error, setError] = useState('')
  const deleteItem = async () => { if (!deleting) return; setError(''); try { await onDelete?.(deleting.id); setDeleting(null) } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : '删除联系人失败，请重试。') } }
  return <><section className="page-heading compact"><div><p className="eyebrow">客户管理</p><h1>联系人</h1><p className="muted">维护关键联系人和沟通渠道，共 {contacts.length} 位。</p></div><button className="primary-button" onClick={() => setEditing('new')}><Plus size={17} /> 新建联系人</button></section>{error && <p className="workspace-feedback" role="alert">{error}</p>}<div className="panel deals-panel"><div className="deal-table"><div className="table-header"><span>联系人</span><span>客户公司</span><span>职位</span><span>联系方式</span><span>操作</span></div>{contacts.map((contact) => <div className="table-row" key={contact.id}><strong className="deal-value">{contact.fullName}{contact.isPrimary ? ' · 主要' : ''}</strong><span>{contact.company ?? '未关联'}</span><span>{contact.jobTitle ?? '未填写'}</span><span>{contact.email ?? contact.phone ?? '未填写'}</span><span><button className="text-button" onClick={() => setEditing(contact)}>编辑</button><button className="text-button" onClick={() => setDeleting(contact)}>删除</button></span></div>)}{contacts.length === 0 && <p className="muted">还没有联系人，先新建一条记录吧。</p>}</div></div>{editing && <ContactModal contact={editing === 'new' ? undefined : editing} companies={companies} onClose={() => setEditing(null)} onSubmit={async (input) => { if (editing === 'new') await onCreate?.(input); else await onUpdate?.(editing.id, input); setEditing(null) }} />}{deleting && <ConfirmDeleteDialog title="删除联系人" description={`确定删除联系人“${deleting.fullName}”吗？此操作不可撤销。`} onClose={() => setDeleting(null)} onConfirm={deleteItem} />}</>
}

function CompanyModal({ company, onClose, onSubmit }: { company?: CrmCompany; onClose: () => void; onSubmit: (input: CompanyInput) => Promise<void> }) {
  const [pending, setPending] = useState(false)
  const form = useForm<CompanyInput>({ resolver: zodResolver(companySchema), defaultValues: { name: company?.name ?? '', industry: company?.industry ?? '', website: company?.website ?? '', phone: company?.phone ?? '', email: company?.email ?? '', status: company?.status ?? 'lead' } })
  const submit = form.handleSubmit(async (input) => { setPending(true); try { await onSubmit(input) } catch (error) { form.setError('root', { message: error instanceof Error ? error.message : '保存失败，请重试。' }) } finally { setPending(false) } })
  return <CrudModal title={company ? '编辑客户公司' : '新建客户公司'} onClose={onClose}><form onSubmit={submit}><div className="form-grid"><label>客户公司名称<input {...form.register('name')} placeholder="例如：远山科技" /></label><label>合作状态<select {...form.register('status')}>{Object.entries(companyStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>所属行业<input {...form.register('industry')} placeholder="例如：企业软件" /></label><label>联系电话<input {...form.register('phone')} placeholder="例如：13800001001" /></label><label>联系邮箱<input {...form.register('email')} placeholder="例如：hello@example.com" /></label><label>官网地址<input {...form.register('website')} placeholder="https://example.com" /></label></div><FormErrors message={form.formState.errors.name?.message ?? form.formState.errors.email?.message ?? form.formState.errors.root?.message} /><ModalActions pending={pending} onClose={onClose} label="保存客户" /></form></CrudModal>
}

function ContactModal({ contact, companies, onClose, onSubmit }: { contact?: CrmContact; companies: CrmCompany[]; onClose: () => void; onSubmit: (input: ContactInput) => Promise<void> }) {
  const [pending, setPending] = useState(false)
  const form = useForm<ContactInput>({ resolver: zodResolver(contactSchema), defaultValues: { fullName: contact?.fullName ?? '', jobTitle: contact?.jobTitle ?? '', email: contact?.email ?? '', phone: contact?.phone ?? '', companyId: contact?.companyId ?? '', isPrimary: contact?.isPrimary ?? false } })
  const submit = form.handleSubmit(async (input) => { setPending(true); try { await onSubmit(input) } catch (error) { form.setError('root', { message: error instanceof Error ? error.message : '保存失败，请重试。' }) } finally { setPending(false) } })
  return <CrudModal title={contact ? '编辑联系人' : '新建联系人'} onClose={onClose}><form onSubmit={submit}><div className="form-grid"><label>联系人姓名<input {...form.register('fullName')} placeholder="例如：沈知远" /></label><label>客户公司<select {...form.register('companyId')}><option value="">暂不关联</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label><label>职位<input {...form.register('jobTitle')} placeholder="例如：运营总监" /></label><label>联系电话<input {...form.register('phone')} placeholder="例如：13800001001" /></label><label>联系邮箱<input {...form.register('email')} placeholder="例如：hello@example.com" /></label><label className="checkbox-label"><input type="checkbox" {...form.register('isPrimary')} /> 设为主要联系人</label></div><FormErrors message={form.formState.errors.fullName?.message ?? form.formState.errors.email?.message ?? form.formState.errors.root?.message} /><ModalActions pending={pending} onClose={onClose} label="保存联系人" /></form></CrudModal>
}

function ConfirmDeleteDialog({ title, description, onClose, onConfirm }: { title: string; description: string; onClose: () => void; onConfirm: () => Promise<void> }) {
  const [pending, setPending] = useState(false)
  const confirm = async () => { setPending(true); try { await onConfirm() } finally { setPending(false) } }
  return <CrudModal title={title} onClose={onClose}><p className="muted">{description}</p><div className="modal-actions"><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={pending} onClick={() => { void confirm() }}>{pending ? '删除中...' : '确认删除'}</button></div></CrudModal>
}

function CrudModal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="crud-modal-title"><div className="modal-heading"><div><p className="eyebrow">客户管理</p><h2 id="crud-modal-title">{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="关闭"><X size={18} /></button></div>{children}</div></div>
}

function FormErrors({ message }: { message?: string }) { return message ? <p className="workspace-feedback" role="alert">{message}</p> : null }

function ModalActions({ pending, onClose, label }: { pending: boolean; onClose: () => void; label: string }) { return <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={pending}>{pending ? '保存中...' : label}</button></div> }

function NewDealModal({ companies, onClose, onCreate }: { companies: CrmWorkspaceData['companies']; onClose: () => void; onCreate: (input: NewDealInput) => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? '')
  const [value, setValue] = useState('')
  const [stage, setStage] = useState<CrmStage>('new')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const submit = async () => { setPending(true); setError(''); try { await onCreate({ title, companyId, value: Number(value) || 0, stage }) } catch (createError) { setError(createError instanceof Error ? createError.message : '商机创建失败，请重试。') } finally { setPending(false) } }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="new-deal-title"><div className="modal-heading"><div><p className="eyebrow">销售管道</p><h2 id="new-deal-title">新建商机</h2></div><button className="icon-button" onClick={onClose} aria-label="关闭"><X size={18} /></button></div><div className="form-grid"><label>商机名称<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：年度系统采购项目" /></label><label>客户公司<select value={companyId} onChange={(event) => setCompanyId(event.target.value)}>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label><label>预计金额<input value={value} onChange={(event) => setValue(event.target.value)} placeholder="0" inputMode="numeric" /></label><label>销售阶段<select value={stage} onChange={(event) => setStage(event.target.value as CrmStage)}>{crmStages.map((item) => <option key={item} value={item}>{stageLabels[item]}</option>)}</select></label></div>{error && <p className="workspace-feedback" role="alert">{error}</p>}<div className="modal-actions"><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={!title || !companyId || pending} onClick={() => { void submit() }}>{pending ? '保存中...' : '创建商机'}</button></div></div></div>
}

function CrmWorkspace() {
  const { session, signOut } = useAuth()
  const queryClient = useQueryClient()
  const workspaceQuery = useCrmWorkspace(session!)
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ['crm-workspace', session!.user.id] }) }
  const moveMutation = useMutation({ mutationFn: ({ id, stage }: { id: string; stage: CrmStage }) => updateDealStage(id, stage), onSuccess: refresh })
  const createMutation = useMutation({ mutationFn: (input: NewDealInput) => createDeal({ ...input, ownerId: session!.user.id }), onSuccess: refresh })
  const createCompanyMutation = useMutation({ mutationFn: (input: CompanyInput) => createCompany(session!.user.id, input), onSuccess: refresh })
  const updateCompanyMutation = useMutation({ mutationFn: ({ id, input }: { id: string; input: CompanyInput }) => updateCompany(id, input), onSuccess: refresh })
  const deleteCompanyMutation = useMutation({ mutationFn: deleteCompany, onSuccess: refresh })
  const createContactMutation = useMutation({ mutationFn: (input: ContactInput) => createContact(session!.user.id, input), onSuccess: refresh })
  const updateContactMutation = useMutation({ mutationFn: ({ id, input }: { id: string; input: ContactInput }) => updateContact(id, input), onSuccess: refresh })
  const deleteContactMutation = useMutation({ mutationFn: deleteContact, onSuccess: refresh })
  const createTaskMutation = useMutation({ mutationFn: (input: TaskInput) => createTask(session!.user.id, input), onSuccess: refresh })
  const toggleTaskMutation = useMutation({ mutationFn: ({ id, completed }: { id: string; completed: boolean }) => toggleTaskStatus(id, completed), onSuccess: refresh })
  const deleteTaskMutation = useMutation({ mutationFn: deleteTask, onSuccess: refresh })

  if (workspaceQuery.isLoading) return <main className="auth-screen"><div className="auth-card auth-loading"><div className="brand-mark"><Sparkles size={19} /></div><p>正在准备你的销售工作台...</p></div></main>
  if (workspaceQuery.isError) return <main className="auth-screen"><div className="auth-card auth-setup"><div className="auth-setup-icon"><X size={22} /></div><h1>工作台加载失败</h1><p>{workspaceQuery.error instanceof Error ? workspaceQuery.error.message : '请检查 Supabase 配置后重试。'}</p><button className="primary-button" onClick={() => { void workspaceQuery.refetch() }}>重试</button></div></main>
  return <FlowDeskShell workspace={workspaceQuery.data} onMoveDeal={async (id, stage) => { await moveMutation.mutateAsync({ id, stage }) }} onCreateDeal={async (input) => { await createMutation.mutateAsync(input) }} onCreateCompany={async (input) => { await createCompanyMutation.mutateAsync(input) }} onUpdateCompany={async (id, input) => { await updateCompanyMutation.mutateAsync({ id, input }) }} onDeleteCompany={async (id) => { await deleteCompanyMutation.mutateAsync(id) }} onCreateContact={async (input) => { await createContactMutation.mutateAsync(input) }} onUpdateContact={async (id, input) => { await updateContactMutation.mutateAsync({ id, input }) }} onDeleteContact={async (id) => { await deleteContactMutation.mutateAsync(id) }} onCreateTask={async (input) => { await createTaskMutation.mutateAsync(input) }} onToggleTask={async (id, completed) => { await toggleTaskMutation.mutateAsync({ id, completed }) }} onDeleteTask={async (id) => { await deleteTaskMutation.mutateAsync(id) }} onSignOut={signOut} />
}

function AppContent() {
  const { session, loading } = useAuth()
  if (loading) return <main className="auth-screen"><div className="auth-card auth-loading"><div className="brand-mark"><Sparkles size={19} /></div><p>正在连接 FlowDesk...</p></div></main>
  if (!session) return <AuthPage />
  return <CrmWorkspace />
}

function App() {
  return <AuthProvider><AppContent /></AuthProvider>
}

export default App

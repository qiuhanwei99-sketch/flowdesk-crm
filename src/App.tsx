import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import { createDeal, updateDealStage } from './features/crm/api'
import { crmStages, stageLabels, type CrmDeal, type CrmStage, type CrmWorkspaceData } from './features/crm/types'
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
    { id: 'preview-yuanshan', name: '远山科技' },
    { id: 'preview-mumian', name: '木棉零售' },
    { id: 'preview-xinghe', name: '星河教育' },
    { id: 'preview-qinghe', name: '青禾物流' },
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
}: {
  workspace?: CrmWorkspaceData
  onMoveDeal?: (dealId: string, stage: CrmStage) => Promise<void>
  onCreateDeal?: (input: NewDealInput) => Promise<void>
  onSignOut?: () => Promise<void>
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
        <div className="page-content">{saveError && <p className="workspace-feedback" role="alert">{saveError}</p>}{activeView === 'dashboard' && <Dashboard onNewDeal={() => setShowNewDeal(true)} deals={deals} activities={workspace.activities} tasks={workspace.tasks} companyCount={workspace.companies.length} displayName={workspace.displayName} />}{activeView === 'companies' && <EntityPlaceholder title="客户公司" icon={<Building2 size={22} />} description={`当前工作区已有 ${workspace.companies.length} 家客户公司。`} action="新建客户" />}{activeView === 'contacts' && <EntityPlaceholder title="联系人" icon={<ContactRound size={22} />} description="联系人模块将在下一阶段接入完整的创建、筛选和详情流程。" action="新建联系人" />}{activeView === 'deals' && <DealsView deals={filteredDeals} onMove={moveDeal} onNewDeal={() => setShowNewDeal(true)} />}{activeView === 'tasks' && <TasksView tasks={workspace.tasks} />}</div>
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

function TasksView({ tasks }: { tasks: CrmWorkspaceData['tasks'] }) {
  return <><section className="page-heading compact"><div><p className="eyebrow">销售执行</p><h1>跟进任务</h1><p className="muted">按照截止时间排序。</p></div><button className="primary-button"><Plus size={17} /> 新建任务</button></section><div className="task-layout"><div className="panel task-panel"><div className="panel-heading"><div><h2>我的任务</h2><p>来自当前工作区</p></div><button className="secondary-button"><Filter size={16} /> 筛选</button></div><div className="task-list">{tasks.map((task) => <div className={`task-item ${task.status === 'completed' ? 'completed' : ''}`} key={task.id}><button className="check-button" aria-label={`完成${task.title}`}>{task.status === 'completed' ? <CheckCircle2 size={21} /> : <span />}</button><div><strong>{task.title}</strong><span>{task.company ?? '未关联客户'}</span></div><div className="task-meta"><span className={task.priority === 'high' ? 'priority-high' : ''}>{task.priority === 'high' ? '高优先级' : task.priority === 'low' ? '低优先级' : '普通'}</span><time>{formatDate(task.dueAt)}</time></div></div>)}{tasks.length === 0 && <p className="muted">暂无任务</p>}</div></div><div className="panel task-side-panel"><div className="task-side-icon"><CalendarClock size={22} /></div><h2>保持跟进节奏</h2><p>每天完成 3 个高价值跟进动作，销售机会更容易持续向前。</p><div className="mini-stat"><span>任务完成率</span><strong>{tasks.length ? `${Math.round(tasks.filter((task) => task.status === 'completed').length / tasks.length * 100)}%` : '0%'}</strong></div><div className="progress-track"><div className="progress-value progress-76" /></div></div></div></>
}

function EntityPlaceholder({ title, icon, description, action }: { title: string; icon: React.ReactNode; description: string; action: string }) {
  return <><section className="page-heading compact"><div><p className="eyebrow">客户管理</p><h1>{title}</h1><p className="muted">{description}</p></div><button className="primary-button"><Plus size={17} /> {action}</button></section><div className="empty-state panel"><div className="empty-icon">{icon}</div><h2>完整管理界面即将到来</h2><p>下一阶段会补齐创建、编辑、筛选和详情时间线；数据隔离策略已经在数据库层生效。</p></div></>
}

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

  if (workspaceQuery.isLoading) return <main className="auth-screen"><div className="auth-card auth-loading"><div className="brand-mark"><Sparkles size={19} /></div><p>正在准备你的销售工作台...</p></div></main>
  if (workspaceQuery.isError) return <main className="auth-screen"><div className="auth-card auth-setup"><div className="auth-setup-icon"><X size={22} /></div><h1>工作台加载失败</h1><p>{workspaceQuery.error instanceof Error ? workspaceQuery.error.message : '请检查 Supabase 配置后重试。'}</p><button className="primary-button" onClick={() => { void workspaceQuery.refetch() }}>重试</button></div></main>
  return <FlowDeskShell workspace={workspaceQuery.data} onMoveDeal={async (id, stage) => { await moveMutation.mutateAsync({ id, stage }) }} onCreateDeal={async (input) => { await createMutation.mutateAsync(input) }} onSignOut={signOut} />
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

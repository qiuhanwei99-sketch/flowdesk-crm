import { useMemo, useState } from 'react'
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
import './App.css'

type ViewKey = 'dashboard' | 'companies' | 'contacts' | 'deals' | 'tasks'

type Deal = {
  id: number
  title: string
  company: string
  value: number
  stage: '新线索' | '已确认' | '方案报价' | '商务谈判'
  owner: string
  due: string
  tone: string
}

const navItems: Array<{ key: ViewKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'dashboard', label: '工作台', icon: LayoutDashboard },
  { key: 'companies', label: '客户公司', icon: Building2 },
  { key: 'contacts', label: '联系人', icon: ContactRound },
  { key: 'deals', label: '销售管道', icon: Target },
  { key: 'tasks', label: '跟进任务', icon: ClipboardCheck },
]

const initialDeals: Deal[] = [
  { id: 1, title: '年度 CRM 订阅项目', company: '远山科技', value: 128000, stage: '商务谈判', owner: '林然', due: '今天', tone: 'purple' },
  { id: 2, title: '客户服务流程升级', company: '木棉零售', value: 86000, stage: '方案报价', owner: '周宁', due: '明天', tone: 'blue' },
  { id: 3, title: '销售团队数据看板', company: '星河教育', value: 52000, stage: '已确认', owner: '林然', due: '周五', tone: 'orange' },
  { id: 4, title: '跨区域客户管理试点', company: '青禾物流', value: 36000, stage: '新线索', owner: '周宁', due: '下周一', tone: 'green' },
]

const stageOptions: Deal['stage'][] = ['新线索', '已确认', '方案报价', '商务谈判']

const currency = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
  maximumFractionDigits: 0,
})

export function FlowDeskShell() {
  const [activeView, setActiveView] = useState<ViewKey>('dashboard')
  const [deals, setDeals] = useState(initialDeals)
  const [search, setSearch] = useState('')
  const [showNewDeal, setShowNewDeal] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const filteredDeals = useMemo(
    () => deals.filter((deal) => `${deal.title}${deal.company}`.toLowerCase().includes(search.toLowerCase())),
    [deals, search],
  )

  const moveDeal = (dealId: number, stage: Deal['stage']) => {
    setDeals((current) => current.map((deal) => (deal.id === dealId ? { ...deal, stage } : deal)))
  }

  const activeLabel = navItems.find((item) => item.key === activeView)?.label ?? '工作台'

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Sparkles size={18} strokeWidth={2.4} /></div>
          <div>
            <strong>FlowDesk</strong>
            <span>CRM workspace</span>
          </div>
          <button className="icon-button sidebar-close" aria-label="关闭菜单" onClick={() => setMobileNavOpen(false)}><X size={18} /></button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar">FD</div>
          <div><span>我的销售团队</span><small>个人工作区</small></div>
          <ChevronDown size={15} />
        </div>

        <nav className="primary-nav" aria-label="主导航">
          <span className="nav-caption">工作区</span>
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`nav-item ${activeView === key ? 'active' : ''}`}
              onClick={() => { setActiveView(key); setMobileNavOpen(false) }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {key === 'tasks' && <em>4</em>}
            </button>
          ))}
          <span className="nav-caption nav-caption-spaced">分析</span>
          <button className="nav-item" onClick={() => setActiveView('dashboard')}><BarChart3 size={18} /><span>销售报表</span></button>
        </nav>

        <div className="sidebar-footer">
          <div className="trial-card">
            <div className="trial-icon"><TrendingUp size={16} /></div>
            <strong>本月进度</strong>
            <span>已完成目标的 68%</span>
            <div className="progress-track"><div className="progress-value" /></div>
          </div>
          <button className="nav-item"><Settings2 size={18} /><span>工作区设置</span></button>
          <div className="user-row">
            <div className="user-avatar">林</div>
            <div><strong>林然</strong><span>管理员</span></div>
            <button className="icon-button" aria-label="退出登录"><LogIn size={16} /></button>
          </div>
        </div>
      </aside>

      {mobileNavOpen && <button className="mobile-overlay" aria-label="关闭菜单" onClick={() => setMobileNavOpen(false)} />}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="打开菜单" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button>
            <div className="breadcrumb"><span>工作区</span><span>/</span><strong>{activeLabel}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="search-box"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索客户、商机..." /></label>
            <button className="icon-button notification-button" aria-label="通知"><Bell size={18} /><i /></button>
            <div className="topbar-avatar">林</div>
          </div>
        </header>

        <div className="page-content">
          {activeView === 'dashboard' && <Dashboard onNewDeal={() => setShowNewDeal(true)} deals={deals} />}
          {activeView === 'companies' && <EntityPlaceholder title="客户公司" icon={<Building2 size={22} />} description="集中管理客户资料、行业信息和合作状态。" action="新建客户" />}
          {activeView === 'contacts' && <EntityPlaceholder title="联系人" icon={<ContactRound size={22} />} description="记录关键联系人，让每次沟通都有上下文。" action="新建联系人" />}
          {activeView === 'deals' && <DealsView deals={filteredDeals} onMove={moveDeal} onNewDeal={() => setShowNewDeal(true)} />}
          {activeView === 'tasks' && <TasksView />}
        </div>
      </main>

      {showNewDeal && <NewDealModal onClose={() => setShowNewDeal(false)} onCreate={(deal) => { setDeals((current) => [...current, deal]); setShowNewDeal(false); setActiveView('deals') }} />}
    </div>
  )
}

function Dashboard({ onNewDeal, deals }: { onNewDeal: () => void; deals: Deal[] }) {
  return (
    <>
      <section className="page-heading">
        <div><p className="eyebrow">星期一，3 月 18 日</p><h1>早上好，林然 <span>👋</span></h1><p className="muted">这是你的销售概览，继续推进几个重要机会吧。</p></div>
        <button className="primary-button" onClick={onNewDeal}><Plus size={17} /> 新建商机</button>
      </section>

      <section className="metric-grid">
        <MetricCard label="销售管道金额" value="¥302,000" change="+12.5%" icon={<CircleDollarSign size={19} />} tone="purple" note="较上月" />
        <MetricCard label="预计成交金额" value="¥168,400" change="+8.2%" icon={<TrendingUp size={19} />} tone="blue" note="加权预测" />
        <MetricCard label="新增客户" value="24" change="+18.1%" icon={<UsersRound size={19} />} tone="orange" note="本月累计" />
        <MetricCard label="待跟进任务" value="12" change="4 项逾期" icon={<CalendarClock size={19} />} tone="green" note="需要关注" negative />
      </section>

      <section className="dashboard-grid">
        <div className="panel pipeline-panel">
          <div className="panel-heading"><div><h2>销售管道</h2><p>本月商机阶段分布</p></div><button className="text-button">查看全部 <span>→</span></button></div>
          <div className="pipeline-bars">
            {[
              ['新线索', 42, 'bar-green'], ['已确认', 68, 'bar-blue'], ['方案报价', 54, 'bar-orange'], ['商务谈判', 82, 'bar-purple'],
            ].map(([label, percent, tone]) => <div className="bar-row" key={label}><div className="bar-label"><span>{label}</span><strong>{percent}%</strong></div><div className="bar-track"><div className={`bar-fill ${tone}`} style={{ width: `${percent}%` }} /></div></div>)}
          </div>
          <div className="pipeline-summary"><div><span>开放商机</span><strong>18</strong></div><div><span>平均成交周期</span><strong>26 天</strong></div><div><span>赢单率</span><strong className="positive">42.8%</strong></div></div>
        </div>
        <div className="panel activity-panel">
          <div className="panel-heading"><div><h2>近期动态</h2><p>团队最新跟进记录</p></div><button className="icon-button"><Filter size={16} /></button></div>
          <div className="activity-list">
            <Activity initials="周" tone="orange" title="周宁完成了任务" detail="给木棉零售发送报价方案" time="10 分钟前" />
            <Activity initials="林" tone="purple" title="林然更新了商机" detail="远山科技 · 商务谈判" time="1 小时前" />
            <Activity initials="陈" tone="blue" title="新增了一位联系人" detail="陈思远 · 星河教育" time="昨天 16:42" />
            <Activity initials="周" tone="green" title="创建了跟进任务" detail="联系青禾物流确认需求" time="昨天 14:18" />
          </div>
        </div>
      </section>

      <section className="panel deals-panel">
        <div className="panel-heading"><div><h2>重点商机</h2><p>需要你近期关注的销售机会</p></div><button className="text-button">进入销售管道 <span>→</span></button></div>
        <div className="deal-table"><div className="table-header"><span>商机名称</span><span>客户公司</span><span>阶段</span><span>金额</span><span>预计成交</span></div>{deals.slice(0, 3).map((deal) => <div className="table-row" key={deal.id}><div className="deal-name"><span className={`deal-dot ${deal.tone}`} /><strong>{deal.title}</strong></div><span className="company-name">{deal.company}</span><StageBadge stage={deal.stage} /><strong className="deal-value">{currency.format(deal.value)}</strong><span className="due-date">{deal.due}</span></div>)}</div>
      </section>
    </>
  )
}

function MetricCard({ label, value, change, icon, tone, note, negative = false }: { label: string; value: string; change: string; icon: React.ReactNode; tone: string; note: string; negative?: boolean }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div className="metric-copy"><span>{label}</span><strong>{value}</strong><small className={negative ? 'warning' : 'positive'}>{change} <em>{note}</em></small></div></div>
}

function Activity({ initials, tone, title, detail, time }: { initials: string; tone: string; title: string; detail: string; time: string }) {
  return <div className="activity-item"><div className={`activity-avatar ${tone}`}>{initials}</div><div><strong>{title}</strong><span>{detail}</span></div><time>{time}</time></div>
}

function StageBadge({ stage }: { stage: Deal['stage'] }) {
  const tone = stage === '商务谈判' ? 'purple' : stage === '方案报价' ? 'orange' : stage === '已确认' ? 'blue' : 'green'
  return <span className={`stage-badge ${tone}`}><i />{stage}</span>
}

function DealsView({ deals, onMove, onNewDeal }: { deals: Deal[]; onMove: (id: number, stage: Deal['stage']) => void; onNewDeal: () => void }) {
  return <><section className="page-heading compact"><div><p className="eyebrow">销售管理</p><h1>销售管道</h1><p className="muted">拖动商机卡片，实时推进销售阶段。</p></div><button className="primary-button" onClick={onNewDeal}><Plus size={17} /> 新建商机</button></section><div className="view-toolbar"><div className="view-tabs"><button className="selected">看板视图</button><button>列表视图</button></div><button className="secondary-button"><Filter size={16} /> 筛选</button></div><div className="kanban-board">{stageOptions.map((stage) => <div className="kanban-column" key={stage}><div className="kanban-heading"><span><i className={`column-dot ${stage === '商务谈判' ? 'purple' : stage === '方案报价' ? 'orange' : stage === '已确认' ? 'blue' : 'green'}`} />{stage}</span><em>{deals.filter((deal) => deal.stage === stage).length}</em></div>{deals.filter((deal) => deal.stage === stage).map((deal) => <article className="deal-card" key={deal.id}><div className="deal-card-top"><span className={`deal-dot ${deal.tone}`} /><button className="icon-button"><ChevronDown size={15} /></button></div><h3>{deal.title}</h3><p>{deal.company}</p><strong>{currency.format(deal.value)}</strong><div className="deal-card-footer"><span>{deal.owner} · {deal.due}</span><select value={deal.stage} aria-label={`移动${deal.title}`} onChange={(event) => onMove(deal.id, event.target.value as Deal['stage'])}>{stageOptions.map((option) => <option key={option}>{option}</option>)}</select></div></article>)}</div>)}</div></>
}

function TasksView() {
  const tasks = [{ title: '跟进木棉零售报价反馈', company: '木棉零售', time: '今天 14:00', priority: '高优先级', done: false }, { title: '整理远山科技会议纪要', company: '远山科技', time: '今天 17:30', priority: '普通', done: false }, { title: '回访星河教育项目负责人', company: '星河教育', time: '明天 10:00', priority: '普通', done: true }, { title: '准备青禾物流首次沟通材料', company: '青禾物流', time: '周五 09:30', priority: '低优先级', done: false }]
  return <><section className="page-heading compact"><div><p className="eyebrow">销售执行</p><h1>跟进任务</h1><p className="muted">把每个客户承诺变成清晰的下一步。</p></div><button className="primary-button"><Plus size={17} /> 新建任务</button></section><div className="task-layout"><div className="panel task-panel"><div className="panel-heading"><div><h2>我的任务</h2><p>按照截止时间排序</p></div><button className="secondary-button"><Filter size={16} /> 筛选</button></div><div className="task-list">{tasks.map((task) => <div className={`task-item ${task.done ? 'completed' : ''}`} key={task.title}><button className="check-button" aria-label={`完成${task.title}`}>{task.done ? <CheckCircle2 size={21} /> : <span />}</button><div><strong>{task.title}</strong><span>{task.company}</span></div><div className="task-meta"><span className={task.priority === '高优先级' ? 'priority-high' : ''}>{task.priority}</span><time>{task.time}</time></div></div>)}</div></div><div className="panel task-side-panel"><div className="task-side-icon"><CalendarClock size={22} /></div><h2>保持跟进节奏</h2><p>每天完成 3 个高价值跟进动作，销售机会更容易持续向前。</p><div className="mini-stat"><span>本周完成率</span><strong>76%</strong></div><div className="progress-track"><div className="progress-value progress-76" /></div></div></div></>
}

function EntityPlaceholder({ title, icon, description, action }: { title: string; icon: React.ReactNode; description: string; action: string }) {
  return <><section className="page-heading compact"><div><p className="eyebrow">客户管理</p><h1>{title}</h1><p className="muted">{description}</p></div><button className="primary-button"><Plus size={17} /> {action}</button></section><div className="empty-state panel"><div className="empty-icon">{icon}</div><h2>客户数据即将到来</h2><p>下一阶段将接入 Supabase 数据库，支持完整的增删改查、筛选和详情时间线。</p><button className="secondary-button"><Sparkles size={16} /> 查看功能计划</button></div></>
}

function NewDealModal({ onClose, onCreate }: { onClose: () => void; onCreate: (deal: Deal) => void }) {
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [value, setValue] = useState('')
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="new-deal-title"><div className="modal-heading"><div><p className="eyebrow">销售管道</p><h2 id="new-deal-title">新建商机</h2></div><button className="icon-button" onClick={onClose} aria-label="关闭"><X size={18} /></button></div><div className="form-grid"><label>商机名称<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：年度系统采购项目" /></label><label>客户公司<input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="选择或输入客户公司" /></label><label>预计金额<input value={value} onChange={(event) => setValue(event.target.value)} placeholder="0" inputMode="numeric" /></label><label>销售阶段<select defaultValue="新线索"><option>新线索</option><option>已确认</option><option>方案报价</option><option>商务谈判</option></select></label></div><div className="modal-actions"><button className="secondary-button" onClick={onClose}>取消</button><button className="primary-button" disabled={!title || !company} onClick={() => onCreate({ id: Date.now(), title, company, value: Number(value) || 0, stage: '新线索', owner: '林然', due: '待安排', tone: 'blue' })}>创建商机</button></div></div></div>
}

function AppContent() {
  const { session, loading } = useAuth()

  if (loading) return <main className="auth-screen"><div className="auth-card auth-loading"><div className="brand-mark"><Sparkles size={19} /></div><p>正在连接 FlowDesk...</p></div></main>
  if (!session) return <AuthPage />
  return <FlowDeskShell />
}

function App() {
  return <AuthProvider><AppContent /></AuthProvider>
}

export default App

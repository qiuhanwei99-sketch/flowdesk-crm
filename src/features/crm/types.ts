export const crmStages = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const

export type CrmStage = (typeof crmStages)[number]

export type CompanyOption = {
  id: string
  name: string
}

export type CrmDeal = {
  id: string
  title: string
  companyId: string
  company: string
  value: number
  stage: CrmStage
  probability: number
  expectedCloseDate: string | null
}

export type CrmActivity = {
  id: string
  type: 'call' | 'email' | 'meeting' | 'note'
  subject: string
  company: string | null
  occurredAt: string
}

export type CrmTask = {
  id: string
  title: string
  company: string | null
  dueAt: string | null
  priority: 'low' | 'normal' | 'high'
  status: 'open' | 'completed'
}

export type CrmWorkspaceData = {
  displayName: string
  companies: CompanyOption[]
  deals: CrmDeal[]
  activities: CrmActivity[]
  tasks: CrmTask[]
}

export const stageLabels: Record<CrmStage, string> = {
  new: '新线索',
  qualified: '已确认',
  proposal: '方案报价',
  negotiation: '商务谈判',
  won: '赢单',
  lost: '已丢单',
}

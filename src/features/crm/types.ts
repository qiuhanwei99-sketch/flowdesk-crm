export const crmStages = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const

export type CrmStage = (typeof crmStages)[number]

export type CompanyOption = {
  id: string
  name: string
}

export type CompanyStatus = 'lead' | 'prospect' | 'customer' | 'inactive'

export type CrmCompany = CompanyOption & {
  industry: string | null
  website: string | null
  phone: string | null
  email: string | null
  status: CompanyStatus
}

export type CompanyInput = {
  name: string
  industry: string
  website: string
  phone: string
  email: string
  status: CompanyStatus
}

export type CrmContact = {
  id: string
  fullName: string
  jobTitle: string | null
  email: string | null
  phone: string | null
  companyId: string | null
  company: string | null
  isPrimary: boolean
}

export type ContactInput = {
  fullName: string
  jobTitle: string
  email: string
  phone: string
  companyId: string
  isPrimary: boolean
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
  companyId: string | null
  dueAt: string | null
  priority: 'low' | 'normal' | 'high'
  status: 'open' | 'completed'
}

export type TaskInput = {
  title: string
  companyId: string
  dueAt: string
  priority: 'low' | 'normal' | 'high'
}

export type CrmWorkspaceData = {
  displayName: string
  companies: CrmCompany[]
  contacts: CrmContact[]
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

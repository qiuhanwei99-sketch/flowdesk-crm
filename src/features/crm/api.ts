import { supabase } from '../../lib/supabase'
import type { CrmStage, CrmWorkspaceData } from './types'

type CompanyRow = { id: string; name: string }
type DealRow = {
  id: string
  title: string
  company_id: string
  value: number | string
  stage: CrmStage
  probability: number
  expected_close_date: string | null
  companies: { name: string }[] | null
}
type ActivityRow = {
  id: string
  type: 'call' | 'email' | 'meeting' | 'note'
  subject: string
  occurred_at: string
  companies: { name: string }[] | null
}
type TaskRow = {
  id: string
  title: string
  due_at: string | null
  priority: 'low' | 'normal' | 'high'
  status: 'open' | 'completed'
  companies: { name: string }[] | null
}

function client() {
  if (!supabase) throw new Error('Supabase 尚未配置')
  return supabase
}

function relatedCompanyName(value: unknown) {
  if (Array.isArray(value)) return typeof value[0]?.name === 'string' ? value[0].name : null
  if (value && typeof value === 'object' && 'name' in value && typeof value.name === 'string') return value.name
  return null
}

export async function seedDemoData() {
  const { error } = await client().rpc('seed_demo_data')
  if (error) throw error
}

export async function fetchWorkspaceData(): Promise<CrmWorkspaceData> {
  const database = client()
  const [profileResult, companiesResult, dealsResult, activitiesResult, tasksResult] = await Promise.all([
    database.from('profiles').select('display_name').single(),
    database.from('companies').select('id, name').order('created_at'),
    database.from('deals').select('id, title, company_id, value, stage, probability, expected_close_date, companies(name)').order('updated_at', { ascending: false }),
    database.from('activities').select('id, type, subject, occurred_at, companies(name)').order('occurred_at', { ascending: false }).limit(4),
    database.from('tasks').select('id, title, due_at, priority, status, companies(name)').order('due_at', { ascending: true }).limit(8),
  ])

  const failed = [profileResult, companiesResult, dealsResult, activitiesResult, tasksResult].find((result) => result.error)
  if (failed?.error) throw failed.error

  const companies = (companiesResult.data ?? []) as CompanyRow[]
  const deals = ((dealsResult.data ?? []) as DealRow[]).map((deal) => ({
    id: deal.id,
    title: deal.title,
    companyId: deal.company_id,
    company: relatedCompanyName(deal.companies) ?? '未命名客户',
    value: Number(deal.value),
    stage: deal.stage,
    probability: deal.probability,
    expectedCloseDate: deal.expected_close_date,
  }))

  return {
    displayName: profileResult.data?.display_name ?? 'FlowDesk 用户',
    companies,
    deals,
    activities: ((activitiesResult.data ?? []) as ActivityRow[]).map((activity) => ({
      id: activity.id,
      type: activity.type,
      subject: activity.subject,
      company: relatedCompanyName(activity.companies),
      occurredAt: activity.occurred_at,
    })),
    tasks: ((tasksResult.data ?? []) as TaskRow[]).map((task) => ({
      id: task.id,
      title: task.title,
      company: relatedCompanyName(task.companies),
      dueAt: task.due_at,
      priority: task.priority,
      status: task.status,
    })),
  }
}

export async function updateDealStage(dealId: string, stage: CrmStage) {
  const { error } = await client().from('deals').update({ stage }).eq('id', dealId)
  if (error) throw error
}

export async function createDeal(input: { ownerId: string; companyId: string; title: string; value: number; stage: CrmStage }) {
  const { error } = await client().from('deals').insert({
    owner_id: input.ownerId,
    company_id: input.companyId,
    title: input.title,
    value: input.value,
    stage: input.stage,
  })
  if (error) throw error
}

import { supabase } from '../../lib/supabase'
import type { CompanyInput, ContactInput, CrmStage, CrmWorkspaceData, TaskInput } from './types'

type CompanyRow = {
  id: string
  name: string
  industry: string | null
  website: string | null
  phone: string | null
  email: string | null
  status: 'lead' | 'prospect' | 'customer' | 'inactive'
}
type ContactRow = {
  id: string
  full_name: string
  job_title: string | null
  email: string | null
  phone: string | null
  company_id: string | null
  is_primary: boolean
  companies: { name: string }[] | { name: string } | null
}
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
  company_id: string | null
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
  const [profileResult, companiesResult, contactsResult, dealsResult, activitiesResult, tasksResult] = await Promise.all([
    database.from('profiles').select('display_name').single(),
    database.from('companies').select('id, name, industry, website, phone, email, status').order('created_at'),
    database.from('contacts').select('id, full_name, job_title, email, phone, company_id, is_primary, companies(name)').order('created_at'),
    database.from('deals').select('id, title, company_id, value, stage, probability, expected_close_date, companies(name)').order('updated_at', { ascending: false }),
    database.from('activities').select('id, type, subject, occurred_at, companies(name)').order('occurred_at', { ascending: false }).limit(4),
    database.from('tasks').select('id, title, company_id, due_at, priority, status, companies(name)').order('due_at', { ascending: true }).limit(8),
  ])

  const failed = [profileResult, companiesResult, contactsResult, dealsResult, activitiesResult, tasksResult].find((result) => result.error)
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
    contacts: ((contactsResult.data ?? []) as ContactRow[]).map((contact) => ({
      id: contact.id,
      fullName: contact.full_name,
      jobTitle: contact.job_title,
      email: contact.email,
      phone: contact.phone,
      companyId: contact.company_id,
      company: relatedCompanyName(contact.companies),
      isPrimary: contact.is_primary,
    })),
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
      companyId: task.company_id,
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

export async function createCompany(ownerId: string, input: CompanyInput) {
  const { error } = await client().from('companies').insert({
    owner_id: ownerId,
    name: input.name.trim(),
    industry: input.industry.trim() || null,
    website: input.website.trim() || null,
    phone: input.phone.trim() || null,
    email: input.email.trim() || null,
    status: input.status,
  })
  if (error) throw error
}

export async function updateCompany(companyId: string, input: CompanyInput) {
  const { error } = await client().from('companies').update({
    name: input.name.trim(), industry: input.industry.trim() || null, website: input.website.trim() || null,
    phone: input.phone.trim() || null, email: input.email.trim() || null, status: input.status,
  }).eq('id', companyId)
  if (error) throw error
}

export async function deleteCompany(companyId: string) {
  const { error } = await client().from('companies').delete().eq('id', companyId)
  if (error) throw error
}

export async function createContact(ownerId: string, input: ContactInput) {
  const { error } = await client().from('contacts').insert({
    owner_id: ownerId, full_name: input.fullName.trim(), job_title: input.jobTitle.trim() || null,
    email: input.email.trim() || null, phone: input.phone.trim() || null,
    company_id: input.companyId || null, is_primary: input.isPrimary,
  })
  if (error) throw error
}

export async function updateContact(contactId: string, input: ContactInput) {
  const { error } = await client().from('contacts').update({
    full_name: input.fullName.trim(), job_title: input.jobTitle.trim() || null, email: input.email.trim() || null,
    phone: input.phone.trim() || null, company_id: input.companyId || null, is_primary: input.isPrimary,
  }).eq('id', contactId)
  if (error) throw error
}

export async function deleteContact(contactId: string) {
  const { error } = await client().from('contacts').delete().eq('id', contactId)
  if (error) throw error
}

export async function createTask(ownerId: string, input: TaskInput) {
  const { error } = await client().from('tasks').insert({
    owner_id: ownerId, title: input.title.trim(), company_id: input.companyId || null,
    due_at: input.dueAt ? new Date(`${input.dueAt}T09:00:00`).toISOString() : null, priority: input.priority,
  })
  if (error) throw error
}

export async function toggleTaskStatus(taskId: string, completed: boolean) {
  const { error } = await client().from('tasks').update({
    status: completed ? 'completed' : 'open', completed_at: completed ? new Date().toISOString() : null,
  }).eq('id', taskId)
  if (error) throw error
}

export async function deleteTask(taskId: string) {
  const { error } = await client().from('tasks').delete().eq('id', taskId)
  if (error) throw error
}

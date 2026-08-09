import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'

function parseEnvironment(source) {
  return Object.fromEntries(source.split(/\r?\n/).flatMap((line) => {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (!match || match[1].startsWith('#')) return []
    return [[match[1], match[2].replace(/^['"]|['"]$/g, '')]]
  }))
}

function requireSuccess(result, action) {
  if (result.error) throw new Error(`${action}: ${result.error.message}`)
  return result.data
}

async function main() {
  const environment = parseEnvironment(await readFile('.env.local', 'utf8'))
  const url = environment.VITE_SUPABASE_URL
  const publishableKey = environment.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !publishableKey) throw new Error('缺少 .env.local 中的 Supabase URL 或 Publishable key')

  const clientA = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const clientB = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  let companyAId
  let companyBId

  try {
    const authA = requireSuccess(await clientA.auth.signInAnonymously({ options: { data: { display_name: 'RLS 验证 A' } } }), '创建验证身份 A')
    const authB = requireSuccess(await clientB.auth.signInAnonymously({ options: { data: { display_name: 'RLS 验证 B' } } }), '创建验证身份 B')
    if (!authA.user || !authB.user) throw new Error('匿名身份创建后未返回用户')

    const companyA = requireSuccess(await clientA.from('companies').insert({ owner_id: authA.user.id, name: `RLS-A-${suffix}`, status: 'lead' }).select('id').single(), '身份 A 创建测试公司')
    const companyB = requireSuccess(await clientB.from('companies').insert({ owner_id: authB.user.id, name: `RLS-B-${suffix}`, status: 'lead' }).select('id').single(), '身份 B 创建测试公司')
    companyAId = companyA.id
    companyBId = companyB.id

    const crossRead = requireSuccess(await clientB.from('companies').select('id').eq('id', companyAId), '身份 B 查询身份 A 的公司')
    const crossUpdate = requireSuccess(await clientB.from('companies').update({ notes: 'RLS breach' }).eq('id', companyAId).select('id'), '身份 B 修改身份 A 的公司')
    const crossDelete = requireSuccess(await clientB.from('companies').delete().eq('id', companyAId).select('id'), '身份 B 删除身份 A 的公司')

    if (crossRead.length || crossUpdate.length || crossDelete.length) throw new Error('RLS 隔离失败：身份 B 访问了身份 A 的测试数据')

    const ownReadA = requireSuccess(await clientA.from('companies').select('id').eq('id', companyAId), '身份 A 查询自己的公司')
    const ownReadB = requireSuccess(await clientB.from('companies').select('id').eq('id', companyBId), '身份 B 查询自己的公司')
    if (ownReadA.length !== 1 || ownReadB.length !== 1) throw new Error('RLS 验证失败：身份无法读取自己的测试数据')

    console.log('RLS 验证通过：身份 B 无法读取、修改或删除身份 A 的公司；两个身份均可读取自己的公司。')
  } finally {
    if (companyAId) await clientA.from('companies').delete().eq('id', companyAId)
    if (companyBId) await clientB.from('companies').delete().eq('id', companyBId)
    await Promise.all([clientA.auth.signOut(), clientB.auth.signOut()])
  }
}

main().catch((error) => {
  console.error(`RLS 验证失败：${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})

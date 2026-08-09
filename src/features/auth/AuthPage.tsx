import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Sparkles, UserRound } from 'lucide-react'
import { useAuth } from './auth-context'

type AuthMode = 'signIn' | 'signUp'

export function AuthPage() {
  const { isConfigured, signInAsGuest, signInWithPassword, signUpWithPassword } = useAuth()
  const [mode, setMode] = useState<AuthMode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setMessage('')
    setError('')
    try {
      if (mode === 'signIn') {
        await signInWithPassword(email, password)
      } else {
        const hasSession = await signUpWithPassword(email, password, displayName)
        setMessage(hasSession ? '注册成功，正在进入工作台。' : '注册成功，请检查邮箱完成确认后再登录。')
        if (hasSession) setMode('signIn')
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : '操作失败，请稍后重试。')
    } finally {
      setPending(false)
    }
  }

  const guestLogin = async () => {
    setPending(true)
    setMessage('')
    setError('')
    try {
      await signInAsGuest()
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : '游客登录失败，请稍后重试。')
    } finally {
      setPending(false)
    }
  }

  return <main className="auth-screen"><div className="auth-decoration auth-decoration-one" /><div className="auth-decoration auth-decoration-two" /><section className="auth-card"><div className="auth-brand"><div className="brand-mark"><Sparkles size={19} /></div><div><strong>FlowDesk</strong><span>CRM workspace</span></div></div>{isConfigured ? <><div className="auth-heading"><p className="eyebrow">销售工作台</p><h1>{mode === 'signIn' ? '欢迎回来' : '创建你的工作区'}</h1><p>{mode === 'signIn' ? '登录后继续管理客户和销售机会。' : '用一个免费账号开始模拟 CRM 流程。'}</p></div><button className="guest-button" onClick={guestLogin} disabled={pending}><Sparkles size={17} /><span>一键体验演示</span><ArrowRight size={16} /></button><div className="auth-divider"><span>或使用邮箱</span></div><form onSubmit={submit} className="auth-form">{mode === 'signUp' && <label><span>你的称呼</span><div className="auth-input"><UserRound size={16} /><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="例如：林然" autoComplete="name" /></div></label>}<label><span>邮箱地址</span><div className="auth-input"><Mail size={16} /><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></div></label><label><span>密码</span><div className="auth-input"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="至少 6 位字符" autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'} /><button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? '隐藏密码' : '显示密码'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>{error && <p className="auth-feedback error">{error}</p>}{message && <p className="auth-feedback success">{message}</p>}<button className="primary-button auth-submit" type="submit" disabled={pending}>{pending ? '处理中...' : mode === 'signIn' ? '登录工作台' : '注册账号'}<ArrowRight size={16} /></button></form><p className="auth-switch">{mode === 'signIn' ? '还没有账号？' : '已经有账号？'}<button onClick={() => { setMode(mode === 'signIn' ? 'signUp' : 'signIn'); setError(''); setMessage('') }}>{mode === 'signIn' ? '立即注册' : '返回登录'}</button></p><p className="auth-footnote">游客体验会创建独立的临时数据空间，不会看到其他用户的数据。</p></> : <div className="auth-setup"><div className="auth-setup-icon"><LockKeyhole size={22} /></div><h1>还差一步配置</h1><p>请在项目根目录的 <code>.env.local</code> 中填入 Supabase URL 和 Publishable key，然后重启开发服务器。</p><pre>{'VITE_SUPABASE_URL=...\nVITE_SUPABASE_PUBLISHABLE_KEY=...'}</pre></div>}</section><p className="auth-copyright">FlowDesk CRM · Portfolio project</p></main>
}

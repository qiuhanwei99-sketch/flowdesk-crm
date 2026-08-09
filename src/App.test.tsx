import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App, { FlowDeskShell } from './App'

describe('FlowDesk CRM shell', () => {
  it('renders the dashboard and core navigation', () => {
    render(<FlowDeskShell />)

    expect(screen.getByText('FlowDesk')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /早上好/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '新建商机' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '销售管道' })).toBeInTheDocument()
  })

  it('mounts the authentication boundary', async () => {
    render(<App />)

    await waitFor(() => {
      const hasAuthState = Boolean(
        screen.queryByRole('heading', { name: '欢迎回来' })
        || screen.queryByRole('heading', { name: '还差一步配置' })
        || screen.queryByText('正在连接 FlowDesk...'),
      )
      expect(hasAuthState).toBe(true)
    })
  })

  it('opens customer and contact management forms with validation', async () => {
    const user = userEvent.setup()
    render(<FlowDeskShell />)

    await user.click(screen.getByRole('button', { name: '客户公司' }))
    expect(screen.getByRole('heading', { name: '客户公司' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '新建客户' }))
    expect(screen.getByRole('dialog', { name: '新建客户公司' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '保存客户' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('客户公司名称至少需要 2 个字符')
  })

  it('opens the task form and validates the title', async () => {
    const user = userEvent.setup()
    render(<FlowDeskShell />)

    await user.click(screen.getByRole('button', { name: /跟进任务/ }))
    await user.click(screen.getByRole('button', { name: '新建任务' }))
    expect(screen.getByRole('dialog', { name: '新建任务' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '保存任务' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('任务名称至少需要 2 个字符')
  })
})

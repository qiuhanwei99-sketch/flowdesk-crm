import { render, screen, waitFor } from '@testing-library/react'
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
})

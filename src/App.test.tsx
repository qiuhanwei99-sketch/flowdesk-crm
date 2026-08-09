import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('FlowDesk CRM shell', () => {
  it('renders the dashboard and core navigation', () => {
    render(<App />)

    expect(screen.getByText('FlowDesk')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /早上好/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '新建商机' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '销售管道' })).toBeInTheDocument()
  })
})

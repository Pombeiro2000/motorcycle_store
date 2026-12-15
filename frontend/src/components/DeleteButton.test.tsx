import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DeleteButton } from './DeleteButton'

describe('DeleteButton', () => {
  it('pede confirmação antes de apagar', async () => {
    const onConfirm = vi.fn(async () => {})
    render(<DeleteButton onConfirm={onConfirm} />)

    await userEvent.click(screen.getByRole('button', { name: 'Apagar' }))
    expect(screen.getByText('Apagar definitivamente?')).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Sim, apagar' }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('"Não" cancela sem apagar', async () => {
    const onConfirm = vi.fn(async () => {})
    render(<DeleteButton onConfirm={onConfirm} />)

    await userEvent.click(screen.getByRole('button', { name: 'Apagar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Não' }))
    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Apagar' })).toBeInTheDocument()
  })
})

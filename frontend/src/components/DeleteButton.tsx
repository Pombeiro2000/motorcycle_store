import { useState } from 'react'
import { btn } from './styles'

/** Botão "Apagar" com confirmação em linha antes de executar a ação. */
export function DeleteButton({ onConfirm, label = 'Apagar' }: { onConfirm: () => Promise<void>; label?: string }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!confirming) {
    return (
      <button type="button" className={btn.danger} onClick={() => setConfirming(true)}>
        {label}
      </button>
    )
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label="Confirmar eliminação">
      <span className="text-sm text-zinc-700">Apagar definitivamente?</span>
      <button
        type="button"
        className={`${btn.primary} bg-red-700`}
        disabled={busy}
        autoFocus
        onClick={async () => {
          setBusy(true)
          try {
            await onConfirm()
          } finally {
            setBusy(false)
            setConfirming(false)
          }
        }}
      >
        {busy ? 'A apagar…' : 'Sim, apagar'}
      </button>
      <button type="button" className={btn.secondary} disabled={busy} onClick={() => setConfirming(false)}>
        Não
      </button>
    </span>
  )
}

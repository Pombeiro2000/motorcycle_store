import { useState } from 'react'
import type { FamilyStats } from '../types'
import { btn } from './styles'

/** Gráfico circular de acertos e falhas. */
export function Donut({ correct, total }: { correct: number; total: number }) {
  const percentage = total ? Math.round((correct / total) * 100) : 0
  const circumference = 2 * Math.PI * 52
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg viewBox="0 0 120 120" className="size-40" role="img" aria-label={`${percentage}% de respostas corretas`}>
        <circle cx="60" cy="60" r="52" fill="none" strokeWidth="14" className={total ? 'stroke-zinc-400' : 'stroke-zinc-200'} />
        {correct > 0 && (
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            strokeWidth="14"
            className="stroke-green-600"
            strokeDasharray={`${(correct / total) * circumference} ${circumference}`}
            transform="rotate(-90 60 60)"
          />
        )}
        <text x="60" y="68" textAnchor="middle" className="fill-zinc-900 text-2xl font-bold">
          {percentage}%
        </text>
      </svg>
      <ul className="space-y-1 text-sm">
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-green-600" /> Corretas: <strong>{correct}</strong>
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-zinc-400" /> Erradas: <strong>{total - correct}</strong>
        </li>
      </ul>
    </div>
  )
}

/** Barras e tabela por família. */
export function FamilyTable({ families }: { families: FamilyStats[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 text-zinc-600">
          <tr>
            <th className="py-2 pr-3 font-medium">Família</th>
            <th className="py-2 pr-3 font-medium">Observados</th>
            <th className="py-2 pr-3 font-medium">% do total</th>
            <th className="py-2 pr-3 font-medium">Corretos</th>
            <th className="w-1/3 py-2 font-medium">% de acerto</th>
          </tr>
        </thead>
        <tbody>
          {families.map((f) => (
            <tr key={f.family} className="border-b border-zinc-100">
              <th scope="row" className="py-2 pr-3 font-medium">
                {f.family}
              </th>
              <td className="py-2 pr-3">{f.total}</td>
              <td className="py-2 pr-3">{f.share}%</td>
              <td className="py-2 pr-3">{f.correct}</td>
              <td className="py-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-full bg-zinc-200" aria-hidden>
                    <div className="h-2 rounded-full bg-green-600" style={{ width: `${f.percentage}%` }} />
                  </div>
                  <span className="w-12 text-right">{f.percentage}%</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** O utilizador escolhe o formato no momento de exportar. */
export function ExportControl({ sessionId, label = 'Exportar resultados' }: { sessionId?: number; label?: string }) {
  const [format, setFormat] = useState('pdf')
  const href = `/api/classification/export?format=${format}${sessionId ? `&sessionId=${sessionId}` : ''}`
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-sm">
        <span className="mb-1 block font-medium text-zinc-700">Formato</span>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2"
        >
          <option value="pdf">PDF</option>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
      </label>
      <a href={href} download className={btn.secondary}>
        {label}
      </a>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { apiGet } from './lib/api'

type Item = { id: number; name: string; createdAt: string }

export default function App() {
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiGet<Item[]>('/items').then(setItems).catch((e: Error) => setError(e.message))
  }, [])

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Items</h1>

      {error && <p className="text-red-600">{error}</p>}

      <table className="w-full border-collapse border border-zinc-300 text-left">
        <thead className="bg-zinc-100">
          <tr>
            <th className="border border-zinc-300 px-3 py-2">ID</th>
            <th className="border border-zinc-300 px-3 py-2">Nome</th>
            <th className="border border-zinc-300 px-3 py-2">Criado em</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="border border-zinc-300 px-3 py-2">{item.id}</td>
              <td className="border border-zinc-300 px-3 py-2">{item.name}</td>
              <td className="border border-zinc-300 px-3 py-2">{new Date(item.createdAt).toLocaleString('pt-PT')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}

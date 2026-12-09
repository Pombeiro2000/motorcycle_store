import PDFDocument from 'pdfkit'
import type { exportRows } from './classification.js'

export type ExportData = Awaited<ReturnType<typeof exportRows>>

const COLUMNS = ['Sessão', 'Nº', 'Data', 'Objeto', 'Família', 'Identificado', 'Correto', 'Decisões']

const cells = (r: ExportData['rows'][number]) => [
  String(r.sessionId),
  String(r.position),
  r.answeredAt,
  r.object,
  r.family,
  r.identified,
  r.correct ? 'Sim' : 'Não',
  String(r.decisions),
]

function csvCell(value: string): string {
  // Um valor começado por = + - @ seria interpretado como fórmula pelo Excel
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** CSV com ";" e BOM, para abrir diretamente no Excel em português. */
export function toCsv(data: ExportData): string {
  const lines = [COLUMNS, ...data.rows.map(cells)].map((line) => line.map(csvCell).join(';'))
  return '﻿' + lines.join('\r\n') + '\r\n'
}

export function toPdf(data: ExportData): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'A4', margin: 40 })
  const chunks: Buffer[] = []
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })

  const widths = [40, 25, 80, 95, 95, 95, 40, 45]
  const left = doc.page.margins.left

  const row = (values: string[], bold = false) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(8)
    const height = Math.max(...values.map((v, i) => doc.heightOfString(v, { width: widths[i]! - 6 }))) + 6
    if (doc.y + height > doc.page.height - doc.page.margins.bottom) doc.addPage()
    const top = doc.y
    let x = left
    values.forEach((value, i) => {
      doc.text(value, x + 3, top + 3, { width: widths[i]! - 6 })
      x += widths[i]!
    })
    doc.moveTo(left, top + height).lineTo(x, top + height).strokeColor('#cccccc').stroke()
    doc.x = left
    doc.y = top + height
  }

  doc.font('Helvetica-Bold').fontSize(16).text('Resultados de classificação')
  doc.moveDown(0.5).font('Helvetica').fontSize(10)
  doc.text(`Utilizador: ${data.user.name} (${data.user.email})`)
  doc.text(`Gerado em: ${new Date(data.generatedAt).toLocaleString('pt-PT')}`)
  doc.text(
    `Objetos observados: ${data.summary.total} | Corretos: ${data.summary.correct} | Acerto: ${data.summary.percentage}%`,
  )

  if (data.families.length) {
    doc.moveDown().font('Helvetica-Bold').fontSize(11).text('Por família')
    doc.font('Helvetica').fontSize(10)
    for (const f of data.families) {
      doc.text(`${f.family}: ${f.total} observados (${f.share}%), ${f.correct} corretos (${f.percentage}%)`)
    }
  }

  doc.moveDown().font('Helvetica-Bold').fontSize(11).text('Observações')
  doc.moveDown(0.3)
  row(COLUMNS, true)
  for (const r of data.rows) {
    const values = cells(r)
    values[2] = new Date(r.answeredAt).toLocaleString('pt-PT')
    row(values)
  }

  doc.end()
  return done
}

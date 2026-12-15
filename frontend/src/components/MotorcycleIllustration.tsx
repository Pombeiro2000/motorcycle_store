type Props = {
  /** Cor da carroçaria (hex) */
  color: string
  /** Categoria do modelo: muda alguns detalhes do desenho */
  category?: string
  className?: string
  title?: string
}

/** Ilustração vetorial de uma mota, pintada com a cor escolhida. */
export function MotorcycleIllustration({ color, category, className, title }: Props) {
  const hasFairing = category === 'Desportiva'
  const hasScreen = category === 'Touring' || category === 'Trail'
  const tall = category === 'Trail'
  const wheelY = 178
  const tire = '#1d1d20'
  const metal = '#9a9ca3'
  // contorno subtil para cores claras não desaparecerem no fundo
  const outline = { stroke: '#000000', strokeOpacity: 0.18, strokeWidth: 1.5 }

  return (
    <svg viewBox="0 0 400 240" className={className} role="img" aria-label={title ?? 'Ilustração da mota'}>
      {title && <title>{title}</title>}
      {/* sombra */}
      <ellipse cx="200" cy="230" rx="165" ry="7" fill="currentColor" opacity="0.08" />

      {/* rodas */}
      {[92, 308].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={wheelY} r="46" fill="none" stroke={tire} strokeWidth="13" />
          <circle cx={cx} cy={wheelY} r="33" fill="none" stroke={metal} strokeWidth="3" />
          <circle cx={cx} cy={wheelY} r="9" fill={metal} />
          {tall &&
            [0, 30, 60, 90, 120, 150].map((a) => (
              <line
                key={a}
                x1={cx + 33 * Math.cos((a * Math.PI) / 180)}
                y1={wheelY + 33 * Math.sin((a * Math.PI) / 180)}
                x2={cx - 33 * Math.cos((a * Math.PI) / 180)}
                y2={wheelY - 33 * Math.sin((a * Math.PI) / 180)}
                stroke={metal}
                strokeWidth="1.5"
              />
            ))}
        </g>
      ))}

      {/* braço oscilante e escape */}
      <path d="M92 178 L190 160" stroke="#3a3a40" strokeWidth="9" strokeLinecap="round" />
      <path d="M175 172 Q150 190 108 160 L100 150" stroke={metal} strokeWidth="9" fill="none" strokeLinecap="round" />

      {/* motor */}
      <rect x="160" y="128" width="78" height="50" rx="10" fill="#3a3a40" />
      <rect x="172" y="138" width="30" height="22" rx="4" fill="#55555d" />

      {/* quadro */}
      <path d="M150 112 L250 98 L238 150 L170 152 Z" fill="none" stroke="#2a2a2e" strokeWidth="7" strokeLinejoin="round" />

      {/* garfo dianteiro */}
      <path d="M262 72 L308 178" stroke={metal} strokeWidth="9" strokeLinecap="round" />
      {/* guarda-lamas dianteiro */}
      <path d="M272 140 Q300 118 330 138" stroke={color} strokeWidth="8" fill="none" strokeLinecap="round" />

      {/* traseira */}
      <path d="M62 96 L140 98 L150 116 L80 116 Z" fill={color} {...outline} />
      {/* banco */}
      <path d="M100 96 Q140 82 178 90 L180 102 L104 104 Z" fill="#26262b" />
      {/* depósito */}
      <path d="M172 92 Q205 66 252 76 L258 98 Q230 116 178 116 Z" fill={color} {...outline} />
      <path d="M190 84 Q215 72 244 78" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="4" fill="none" strokeLinecap="round" />

      {/* carenagem (desportiva) */}
      {hasFairing && <path d="M246 74 L300 70 Q318 100 290 136 L240 140 Z" fill={color} {...outline} />}

      {/* guiador e farol */}
      <path d="M250 64 L282 58" stroke="#26262b" strokeWidth="6" strokeLinecap="round" />
      <circle cx="292" cy={hasFairing ? 92 : 88} r="10" fill="#f5f2d0" stroke="#26262b" strokeWidth="3" />

      {/* ecrã alto (touring/trail) */}
      {hasScreen && <path d="M268 74 L284 30 L298 34 L290 80 Z" fill="#a9c6d8" opacity="0.7" />}
    </svg>
  )
}

const DONUT_COLORS: Record<string, string> = {
  DISPONIVEL: '#178A4C',
  EMPRESTADO: '#6C5CE7',
  MANUTENCAO: '#B4740E',
  INATIVO: '#7C87A6',
}

const DONUT_LABELS: Record<string, string> = {
  DISPONIVEL: 'Disponíveis',
  EMPRESTADO: 'Emprestados',
  MANUTENCAO: 'Manutenção',
  INATIVO: 'Inativos',
}

// O anel precisa caber inteiro no viewBox (0–120): raio + metade da espessura ≤ 60.
// Com 54 + 8 = 62 a borda passava 2 unidades do limite e o SVG cortava o anel.
const VIEWBOX = 120
const CENTER = VIEWBOX / 2
const STROKE_WIDTH = 16
const RADIUS = CENTER - STROKE_WIDTH / 2 - 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function EquipmentStatusDonut({
  total,
  porStatus,
}: {
  total: number
  porStatus: { status: string; total: number }[]
}) {
  let offset = 0

  return (
    <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-x-10 gap-y-4">
      <div className="relative size-40 shrink-0">
        <svg viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`} className="size-full -rotate-90 overflow-visible">
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke="#F2F2F9" strokeWidth={STROKE_WIDTH} />
          {total > 0
            ? porStatus.map(({ status, total: statusTotal }) => {
                if (statusTotal === 0) return null
                const fraction = statusTotal / total
                const dash = fraction * CIRCUMFERENCE
                const segment = (
                  <circle
                    key={status}
                    cx={CENTER}
                    cy={CENTER}
                    r={RADIUS}
                    fill="none"
                    stroke={DONUT_COLORS[status]}
                    strokeWidth={STROKE_WIDTH}
                    strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                    strokeDashoffset={-offset}
                  />
                )
                offset += dash
                return segment
              })
            : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-foreground">{total}</span>
          <span className="text-xs text-muted-foreground">total</span>
        </div>
      </div>

      <div className="flex min-w-44 flex-1 flex-col gap-2.5">
        {porStatus.map(({ status, total: statusTotal }) => (
          <div key={status} className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-sm"
              style={{ backgroundColor: DONUT_COLORS[status] }}
            />
            <span className="flex-1 text-sm text-foreground">{DONUT_LABELS[status]}</span>
            <span className="text-sm font-bold text-foreground">{statusTotal}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

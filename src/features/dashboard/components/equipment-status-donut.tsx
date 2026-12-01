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

const RADIUS = 54
const STROKE_WIDTH = 16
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
    <div className="flex items-center gap-5">
      <div className="relative size-[135px] shrink-0">
        <svg viewBox="0 0 120 120" className="-rotate-90 size-full">
          <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="#F2F2F9" strokeWidth={STROKE_WIDTH} />
          {total > 0
            ? porStatus.map(({ status, total: statusTotal }) => {
                if (statusTotal === 0) return null
                const fraction = statusTotal / total
                const dash = fraction * CIRCUMFERENCE
                const segment = (
                  <circle
                    key={status}
                    cx="60"
                    cy="60"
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
          <span className="text-lg font-bold text-foreground">{total}</span>
          <span className="text-[10px] text-muted-foreground">total</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2">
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

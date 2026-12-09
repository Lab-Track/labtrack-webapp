import { useNavigate } from '@tanstack/react-router'
import { Cpu, Gauge, Puzzle, Radar } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import type { Equipamento } from '../types'
import { StatusBadge } from './status-badge'

const CARD_STYLES: { background: string; Icon: ComponentType<{ className?: string }> }[] = [
  { background: 'bg-[#EDEEFF]', Icon: Cpu },
  { background: 'bg-[#DCFCE7]', Icon: Puzzle },
  { background: 'bg-[#F2F2F9]', Icon: Gauge },
  { background: 'bg-[#FEF3C7]', Icon: Radar },
]

export function EquipmentCard({
  equipamento,
  index,
}: {
  equipamento: Equipamento
  index: number
}) {
  const navigate = useNavigate()
  const { background, Icon } = CARD_STYLES[index % CARD_STYLES.length]
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <button
      type="button"
      onClick={() =>
        navigate({ to: '/equipment/$id', params: { id: equipamento.id } })
      }
      className="flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-shadow hover:shadow-md"
    >
      {equipamento.fotoUrl && !imageFailed ? (
        <img
          src={equipamento.fotoUrl}
          alt={equipamento.nome}
          className="h-28 w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div
          className={`flex h-28 items-center justify-center ${background}`}
        >
          <Icon className="icon-pop size-8 text-foreground/70" />
        </div>
      )}
      <div className="flex flex-col gap-1 p-4">
        <span className="font-medium text-foreground">{equipamento.nome}</span>
        <span className="text-sm text-muted-foreground">
          {equipamento.laboratorio}
          {equipamento.bancada ? ` - ${equipamento.bancada}` : ''}
        </span>
        <div className="mt-1 flex items-center justify-between">
          <StatusBadge status={equipamento.status} />
          <span className="text-xs text-muted-foreground">
            {equipamento.qtdDisponivel}/{equipamento.qtdTotal} disp.
          </span>
        </div>
      </div>
    </button>
  )
}

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Equipamento, StatusEquipamento, UnidadeEquipamento } from '../types'
import { STATUS_CONFIG, StatusBadge } from './status-badge'
import { useAtualizarStatusUnidade, useUnidadesEquipamento } from '../use-equipment-detail'

// Só esses status podem ser escolhidos manualmente — EMPRESTADO é definido pelo empréstimo.
const STATUS_OPTIONS: StatusEquipamento[] = ['DISPONIVEL', 'MANUTENCAO', 'DANIFICADO', 'INATIVO']

function UnitRow({
  unidade,
  onUpdate,
  isPending,
}: {
  unidade: UnidadeEquipamento
  onUpdate: (unidadeId: string, status: StatusEquipamento) => void
  isPending: boolean
}) {
  const [status, setStatus] = useState<StatusEquipamento>(unidade.status)
  const emprestada = unidade.status === 'EMPRESTADO'

  return (
    <div className="flex items-center gap-3 py-2.5">
      <span className="w-20 shrink-0 text-sm font-medium text-foreground">
        Unidade #{unidade.unitNumber}
      </span>
      {emprestada ? (
        <div className="flex flex-1 items-center justify-between">
          <StatusBadge status={unidade.status} />
          <span className="text-xs text-muted-foreground">Devolva pra mudar o status</span>
        </div>
      ) : (
        <>
          <Select value={status} onValueChange={(value) => setStatus(value as StatusEquipamento)}>
            <SelectTrigger className="h-9 flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {STATUS_CONFIG[option].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            size="sm"
            disabled={status === unidade.status || isPending}
            onClick={() => onUpdate(unidade.id, status)}
          >
            Salvar
          </Button>
        </>
      )}
    </div>
  )
}

export function EquipmentUnitsCard({ equipamento }: { equipamento: Equipamento }) {
  const unidadesQuery = useUnidadesEquipamento(equipamento.id)
  const mutation = useAtualizarStatusUnidade(equipamento.id)

  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <h2 className="mb-1 text-sm font-semibold text-foreground">
        Status por unidade
      </h2>
      <p className="mb-2 text-sm text-muted-foreground">
        {equipamento.qtdTotal === 1
          ? 'Esta unidade.'
          : `Cada uma das ${equipamento.qtdTotal} unidades pode ter seu próprio status.`}
      </p>

      {unidadesQuery.isPending ? (
        <p className="py-2 text-sm text-muted-foreground">Carregando unidades...</p>
      ) : unidadesQuery.isError ? (
        <p className="py-2 text-sm text-destructive">Não foi possível carregar as unidades.</p>
      ) : (
        <div className="divide-y divide-border">
          {unidadesQuery.data.map((unidade) => (
            <UnitRow
              key={unidade.id}
              unidade={unidade}
              isPending={mutation.isPending}
              onUpdate={(unidadeId, status) => mutation.mutate({ unidadeId, status })}
            />
          ))}
        </div>
      )}
    </div>
  )
}

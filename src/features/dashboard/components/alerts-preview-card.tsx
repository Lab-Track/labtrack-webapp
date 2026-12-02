import { AlertTriangle, CalendarClock, Wrench } from 'lucide-react'
import { Card } from '@/components/ui/card'
import type { Equipamento } from '@/features/equipment/types'
import type { Emprestimo } from '@/features/loans/types'

const DIAS_DEVOLUCAO_PROXIMA = 3
const LIMITE_ALERTAS = 3

interface AlertaItem {
  id: string
  icon: typeof AlertTriangle
  iconClassName: string
  titulo: string
  descricao: string
}

function diasEntre(inicio: Date, fim: Date): number {
  const umDia = 1000 * 60 * 60 * 24
  return Math.round((fim.getTime() - inicio.getTime()) / umDia)
}

export function AlertsPreviewCard({
  emprestimos,
  equipamentosEmManutencao,
}: {
  emprestimos: Emprestimo[]
  equipamentosEmManutencao: Equipamento[]
}) {
  const hoje = new Date()

  const atrasados: AlertaItem[] = emprestimos
    .filter((item) => item.status === 'ATRASADO')
    .map((item) => {
      const dias = Math.max(1, diasEntre(new Date(item.previsaoDevolucao), hoje))
      return {
        id: `atraso-${item.id}`,
        icon: AlertTriangle,
        iconClassName: 'bg-[#FDE2E5] text-[#D6293E]',
        titulo: 'Devolução em atraso',
        descricao: `${item.equipamentoNome} · ${item.aluno.nome} — ${dias} dia${dias > 1 ? 's' : ''} de atraso`,
      }
    })

  const manutencao: AlertaItem[] = equipamentosEmManutencao.map((equipamento) => ({
    id: `manutencao-${equipamento.id}`,
    icon: Wrench,
    iconClassName: 'bg-[#FEF3C7] text-[#B4740E]',
    titulo: 'Manutenção necessária',
    descricao: `${equipamento.nome} está em manutenção`,
  }))

  const proximas: AlertaItem[] = emprestimos
    .filter((item) => {
      if (item.status !== 'EMPRESTADO') return false
      const dias = diasEntre(hoje, new Date(item.previsaoDevolucao))
      return dias >= 0 && dias <= DIAS_DEVOLUCAO_PROXIMA
    })
    .map((item) => {
      const dias = diasEntre(hoje, new Date(item.previsaoDevolucao))
      return {
        id: `proxima-${item.id}`,
        icon: CalendarClock,
        iconClassName: 'bg-[#EDEEFF] text-[#6C5CE7]',
        titulo: 'Devolução próxima',
        descricao:
          dias === 0
            ? `${item.equipamentoNome} · ${item.aluno.nome} vence hoje`
            : `${item.equipamentoNome} · ${item.aluno.nome} vence em ${dias} dia${dias > 1 ? 's' : ''}`,
      }
    })

  const alertas = [...atrasados, ...manutencao, ...proximas].slice(0, LIMITE_ALERTAS)

  return (
    <Card className="gap-1 p-[17px]">
      <h2 className="mb-1 text-sm font-semibold text-foreground">Alertas</h2>

      {alertas.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nenhum alerta no momento.
        </p>
      ) : (
        alertas.map((alerta, index) => (
          <div
            key={alerta.id}
            className={`flex items-start gap-3 py-3 ${index < alertas.length - 1 ? 'border-b border-border' : ''}`}
          >
            <div className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${alerta.iconClassName}`}>
              <alerta.icon className="size-3.5" />
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-foreground">{alerta.titulo}</p>
              <p className="text-sm text-muted-foreground">{alerta.descricao}</p>
            </div>
          </div>
        ))
      )}
    </Card>
  )
}

import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, AlertTriangle, Cpu, Wrench } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { formatDate, formatDateTime } from '@/lib/utils'
import { getUsuario } from '@/lib/auth'
import { useEmprestimos } from '@/features/loans/use-loans'
import { LoanStatusBadge } from '@/features/loans/components/loan-status-badge'
import { useEquipamentosEmManutencao, useEquipmentCounts } from '../use-dashboard'
import { AlertsPreviewCard } from './alerts-preview-card'
import { EquipmentStatusDonut } from './equipment-status-donut'
import { KpiCard } from './kpi-card'
import { LabActivityCard } from './lab-activity-card'

const RECENTES_LIMITE = 3
const MANUTENCAO_PREVIEW_LIMITE = 2

export function DashboardPage() {
  const primeiroNome = getUsuario().nome.split(' ')[0]
  const emprestimosQuery = useEmprestimos()
  const equipamentos = useEquipmentCounts()
  const manutencaoQuery = useEquipamentosEmManutencao(MANUTENCAO_PREVIEW_LIMITE)

  const emprestimos = emprestimosQuery.data ?? []
  const emAtraso = emprestimos.filter((item) => item.status === 'ATRASADO').length
  const recentes = emprestimos.slice(0, RECENTES_LIMITE)

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div>
        <h1 className="text-lg font-semibold text-foreground">Olá, {primeiroNome} 👋</h1>
        <p className="text-sm text-muted-foreground">Veja o resumo do laboratório hoje</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Cpu}
          iconClassName="bg-[#EDEEFF] text-[#6C5CE7]"
          label="Equipamentos cadastrados"
          value={equipamentos.total}
          caption="Total no laboratório"
        />
        <KpiCard
          icon={ArrowLeftRight}
          iconClassName="bg-[#EDEEFF] text-[#6C5CE7]"
          label="Emprestados agora"
          value={emprestimos.length}
          caption="No momento"
        />
        <KpiCard
          icon={Wrench}
          iconClassName="bg-[#FEF3C7] text-[#B4740E]"
          label="Equipamentos em manutenção"
          value={equipamentos.emManutencao}
          caption="Fora de uso no momento"
        />
        <KpiCard
          icon={AlertTriangle}
          iconClassName="bg-[#FDE2E5] text-[#D6293E]"
          label="Empréstimos em atraso"
          value={emAtraso}
          caption="Requer atenção"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="gap-3 p-[17px]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Empréstimos recentes</h2>
            <Link to="/loans" className="text-sm text-primary hover:underline">
              Ver todos
            </Link>
          </div>

          {emprestimosQuery.isPending ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Carregando...</p>
          ) : recentes.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhum empréstimo em andamento.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold tracking-wide text-muted-foreground">
                    <th className="px-2 py-2 font-semibold">Equipamento</th>
                    <th className="px-2 py-2 font-semibold">Aluno</th>
                    <th className="px-2 py-2 font-semibold">Saída</th>
                    <th className="px-2 py-2 font-semibold">Previsão</th>
                    <th className="px-2 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentes.map((item) => (
                    <tr key={item.id} className="border-b border-border last:border-0">
                      <td className="px-2 py-3 font-semibold text-foreground">
                        {item.equipamentoNome}
                      </td>
                      <td className="px-2 py-3 text-foreground">{item.aluno.nome}</td>
                      <td className="px-2 py-3 whitespace-nowrap text-muted-foreground">
                        {formatDateTime(item.dataSaida)}
                      </td>
                      <td className="px-2 py-3 whitespace-nowrap text-muted-foreground">
                        {formatDate(item.previsaoDevolucao)}
                      </td>
                      <td className="px-2 py-3">
                        <LoanStatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="gap-3 p-[17px]">
          <h2 className="text-sm font-semibold text-foreground">Equipamentos por situação</h2>
          {equipamentos.isPending ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Carregando...</p>
          ) : (
            <div className="flex flex-1 items-center justify-center py-2">
              <EquipmentStatusDonut total={equipamentos.total} porStatus={equipamentos.porStatus} />
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <LabActivityCard emprestimos={emprestimos} />
        <AlertsPreviewCard
          emprestimos={emprestimos}
          equipamentosEmManutencao={manutencaoQuery.data?.items ?? []}
        />
      </div>
    </div>
  )
}

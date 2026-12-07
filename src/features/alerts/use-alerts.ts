import { useQuery } from '@tanstack/react-query'
import { fetchEquipamentos } from '@/features/equipment/api'
import { useEmprestimos } from '@/features/loans/use-loans'
import type { AlertaItem } from './types'

const DIAS_DEVOLUCAO_PROXIMA = 3
// Não há endpoint de contagem dedicado para equipamentos em manutenção; um page size alto
// nessa lista (tipicamente pequena) evita paginar só para montar os alertas.
const MANUTENCAO_LIMITE = 50

function diasEntre(inicio: Date, fim: Date): number {
  const umDia = 1000 * 60 * 60 * 24
  return Math.round((fim.getTime() - inicio.getTime()) / umDia)
}

export function useAlertas() {
  const emprestimosQuery = useEmprestimos()
  const manutencaoQuery = useQuery({
    queryKey: ['equipamentos', 'contagem', 'MANUTENCAO', 'lista', MANUTENCAO_LIMITE],
    queryFn: () => fetchEquipamentos({ status: 'MANUTENCAO', pageSize: MANUTENCAO_LIMITE }),
  })

  const emprestimos = emprestimosQuery.data ?? []
  const equipamentosEmManutencao = manutencaoQuery.data?.items ?? []
  const hoje = new Date()

  const atrasados: AlertaItem[] = emprestimos
    .filter((item) => item.status === 'ATRASADO')
    .map((item) => {
      const dias = Math.max(1, diasEntre(new Date(item.previsaoDevolucao), hoje))
      return {
        id: `atraso-${item.id}`,
        tipo: 'ATRASO',
        titulo: 'Devolução em atraso',
        descricao: `${item.equipamentoNome} · ${item.aluno.nome} — ${dias} dia${dias > 1 ? 's' : ''} de atraso`,
        alunoNome: item.aluno.nome,
      }
    })

  const manutencao: AlertaItem[] = equipamentosEmManutencao.map((equipamento) => ({
    id: `manutencao-${equipamento.id}`,
    tipo: 'MANUTENCAO',
    titulo: 'Manutenção necessária',
    descricao: `${equipamento.nome} está em manutenção`,
    alunoNome: null,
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
        tipo: 'PROXIMA',
        titulo: 'Devolução próxima',
        descricao:
          dias === 0
            ? `${item.equipamentoNome} · ${item.aluno.nome} vence hoje`
            : `${item.equipamentoNome} · ${item.aluno.nome} vence em ${dias} dia${dias > 1 ? 's' : ''}`,
        alunoNome: item.aluno.nome,
      }
    })

  return {
    isPending: emprestimosQuery.isPending || manutencaoQuery.isPending,
    alertas: [...atrasados, ...manutencao, ...proximas],
  }
}

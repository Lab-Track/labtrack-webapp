import {
  fetchEquipamentos,
  fetchHistoricoEquipamentoCompleto,
} from '@/features/equipment/api'
import type { Equipamento } from '@/features/equipment/types'
import type { MovimentacaoHistorico } from './types'

const EQUIPAMENTOS_PAGE_SIZE = 100
// Limita as requisições simultâneas de histórico pra não disparar uma por equipamento de uma vez.
const CONCORRENCIA_HISTORICO = 6

async function fetchTodosEquipamentos(): Promise<Equipamento[]> {
  const equipamentos: Equipamento[] = []
  let page = 1
  let totalPages = 1
  while (page <= totalPages) {
    const result = await fetchEquipamentos({ page, pageSize: EQUIPAMENTOS_PAGE_SIZE })
    equipamentos.push(...result.items)
    totalPages = result.totalPages
    page += 1
  }
  return equipamentos
}

// A API não tem um endpoint de histórico geral: junta o histórico (RF05) de cada equipamento
// e ordena tudo da movimentação mais recente para a mais antiga.
export async function fetchHistoricoGeral(): Promise<MovimentacaoHistorico[]> {
  const equipamentos = await fetchTodosEquipamentos()
  const movimentacoes: MovimentacaoHistorico[] = []

  for (let start = 0; start < equipamentos.length; start += CONCORRENCIA_HISTORICO) {
    const lote = equipamentos.slice(start, start + CONCORRENCIA_HISTORICO)
    const historicos = await Promise.all(
      lote.map((equipamento) => fetchHistoricoEquipamentoCompleto(equipamento.id))
    )
    historicos.forEach((historico, index) => {
      const equipamento = lote[index]
      for (const item of historico) {
        movimentacoes.push({
          id: `${equipamento.id}-${item.id}`,
          tipo: item.tipo,
          data: item.data,
          equipamentoId: equipamento.id,
          equipamentoNome: equipamento.nome,
          equipamentoCodigo: equipamento.codigo,
          aluno: item.aluno,
          professor: item.professor,
          quantidade: item.quantidade,
        })
      }
    })
  }

  return movimentacoes.sort(
    (a, b) => new Date(b.data).getTime() - new Date(a.data).getTime()
  )
}

import { useQueries, useQuery } from '@tanstack/react-query'
import { fetchEquipamentos } from '@/features/equipment/api'
import type { StatusEquipamento } from '@/features/equipment/types'

export const DONUT_STATUSES: StatusEquipamento[] = [
  'DISPONIVEL',
  'EMPRESTADO',
  'MANUTENCAO',
  'INATIVO',
]

export function useEquipmentCounts() {
  const totalQuery = useQuery({
    queryKey: ['equipamentos', 'contagem', 'total'],
    queryFn: () => fetchEquipamentos({ pageSize: 1 }),
  })

  const statusQueries = useQueries({
    queries: DONUT_STATUSES.map((status) => ({
      queryKey: ['equipamentos', 'contagem', status],
      queryFn: () => fetchEquipamentos({ status, pageSize: 1 }),
    })),
  })

  const porStatus = DONUT_STATUSES.map((status, index) => ({
    status,
    total: statusQueries[index].data?.total ?? 0,
  }))

  return {
    isPending: totalQuery.isPending || statusQueries.some((query) => query.isPending),
    total: totalQuery.data?.total ?? 0,
    porStatus,
    emManutencao: porStatus.find((item) => item.status === 'MANUTENCAO')?.total ?? 0,
  }
}

export function useEquipamentosEmManutencao(limit: number) {
  return useQuery({
    queryKey: ['equipamentos', 'contagem', 'MANUTENCAO', 'lista', limit],
    queryFn: () => fetchEquipamentos({ status: 'MANUTENCAO', pageSize: limit }),
  })
}

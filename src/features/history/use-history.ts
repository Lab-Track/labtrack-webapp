import { useQuery } from '@tanstack/react-query'
import { fetchHistoricoGeral } from './api'

export function useHistoricoGeral() {
  return useQuery({
    queryKey: ['historico', 'geral'],
    queryFn: fetchHistoricoGeral,
  })
}

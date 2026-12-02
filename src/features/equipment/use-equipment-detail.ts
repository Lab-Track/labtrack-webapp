import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import {
  atualizarEquipamento,
  atualizarStatusUnidade,
  excluirEquipamento,
  fetchEquipamento,
  fetchHistoricoEquipamento,
  fetchUnidadesEquipamento,
} from './api'
import type { AtualizarEquipamentoInput } from './api'
import type { StatusEquipamento } from './types'

export function useEquipamento(id: string) {
  return useQuery({
    queryKey: ['equipamentos', id],
    queryFn: () => fetchEquipamento(id),
  })
}

export function useHistoricoEquipamento(id: string) {
  return useQuery({
    queryKey: ['equipamentos', id, 'historico'],
    queryFn: () => fetchHistoricoEquipamento(id),
  })
}

export function useAtualizarEquipamento(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: AtualizarEquipamentoInput) => atualizarEquipamento(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipamentos'] })
      toast.success('Equipamento atualizado com sucesso.')
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível atualizar o equipamento.')
    },
  })
}

export function useUnidadesEquipamento(id: string) {
  return useQuery({
    queryKey: ['equipamentos', id, 'unidades'],
    queryFn: () => fetchUnidadesEquipamento(id),
  })
}

export function useAtualizarStatusUnidade(equipamentoId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ unidadeId, status }: { unidadeId: string; status: StatusEquipamento }) =>
      atualizarStatusUnidade(equipamentoId, unidadeId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipamentos', equipamentoId, 'unidades'] })
      queryClient.invalidateQueries({ queryKey: ['equipamentos'] })
      toast.success('Status da unidade atualizado com sucesso.')
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível atualizar o status da unidade.')
    },
  })
}

export function useExcluirEquipamento(id: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: () => excluirEquipamento(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipamentos'] })
      toast.success('Equipamento excluído com sucesso.')
      navigate({ to: '/equipment' })
    },
    onError: () => {
      toast.error('Não foi possível excluir o equipamento.')
    },
  })
}
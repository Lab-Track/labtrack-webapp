import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  atualizarEmprestimo,
  cadastrarProfessor,
  fetchEmprestimos,
  fetchProfessores,
  registrarDevolucao,
  registrarEmprestimo,
} from './api'

export function useEmprestimos() {
  return useQuery({
    queryKey: ['emprestimos'],
    queryFn: fetchEmprestimos,
  })
}

export function useProfessores() {
  return useQuery({
    queryKey: ['professores'],
    queryFn: fetchProfessores,
  })
}

export function useCadastrarProfessor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: cadastrarProfessor,
    // O retorno faz a mutation esperar a lista atualizada antes de selecionar o novo professor.
    onSuccess: () => {
      toast.success('Professor cadastrado com sucesso.')
      return queryClient.invalidateQueries({ queryKey: ['professores'] })
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível cadastrar o professor.')
    },
  })
}

export function useRegistrarEmprestimo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: registrarEmprestimo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emprestimos'] })
      queryClient.invalidateQueries({ queryKey: ['equipamentos'] })
      queryClient.invalidateQueries({ queryKey: ['alunos'] })
      queryClient.invalidateQueries({ queryKey: ['historico'] })
      toast.success('Empréstimo registrado com sucesso.')
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível registrar o empréstimo.')
    },
  })
}

export function useAtualizarEmprestimo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: atualizarEmprestimo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emprestimos'] })
      toast.success('Empréstimo atualizado com sucesso.')
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível atualizar o empréstimo.')
    },
  })
}

export function useRegistrarDevolucao() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: registrarDevolucao,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emprestimos'] })
      queryClient.invalidateQueries({ queryKey: ['equipamentos'] })
      queryClient.invalidateQueries({ queryKey: ['alunos'] })
      queryClient.invalidateQueries({ queryKey: ['historico'] })
      toast.success('Devolução registrada com sucesso.')
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível registrar a devolução.')
    },
  })
}

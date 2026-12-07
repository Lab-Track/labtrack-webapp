import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { DEFAULT_ALUNOS_PAGE_SIZE, criarAluno, fetchAlunos } from './api'

export interface AlunoFiltersState {
  search: string
}

export function useAlunosList(filters: AlunoFiltersState) {
  return useInfiniteQuery({
    queryKey: ['alunos', 'lista', filters],
    queryFn: ({ pageParam }) =>
      fetchAlunos({
        page: pageParam,
        pageSize: DEFAULT_ALUNOS_PAGE_SIZE,
        search: filters.search || undefined,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
  })
}

export function useCriarAluno() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: criarAluno,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alunos'] })
      toast.success('Aluno cadastrado com sucesso.')
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível cadastrar o aluno.')
    },
  })
}

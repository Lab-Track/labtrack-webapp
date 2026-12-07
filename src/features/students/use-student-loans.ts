import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import {
  AlunoNaoEncontradoError,
  DEFAULT_HISTORICO_PAGE_SIZE,
  excluirAluno,
  fetchAlunoDetalhe,
  fetchEmprestimosAtivosDoAluno,
  fetchHistoricoAluno,
} from './api'

export function useEmprestimosAtivosDoAluno(matricula: string | null) {
  return useQuery({
    queryKey: ['alunos', matricula, 'emprestimos-ativos'],
    queryFn: () => fetchEmprestimosAtivosDoAluno(matricula!),
    enabled: matricula !== null,
    // Matrícula inexistente é resposta definitiva, não vale repetir.
    retry: (failureCount, error) =>
      !(error instanceof AlunoNaoEncontradoError) && failureCount < 2,
  })
}

export function useAlunoDetalhe(matricula: string) {
  return useQuery({
    queryKey: ['alunos', matricula, 'detalhe'],
    queryFn: () => fetchAlunoDetalhe(matricula),
    retry: (failureCount, error) =>
      !(error instanceof AlunoNaoEncontradoError) && failureCount < 2,
  })
}

export function useHistoricoAluno(matricula: string) {
  return useInfiniteQuery({
    queryKey: ['alunos', matricula, 'historico'],
    queryFn: ({ pageParam }) =>
      fetchHistoricoAluno(matricula, { page: pageParam, pageSize: DEFAULT_HISTORICO_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    retry: (failureCount, error) =>
      !(error instanceof AlunoNaoEncontradoError) && failureCount < 2,
  })
}

export function useExcluirAluno(id: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: () => excluirAluno(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alunos'] })
      toast.success('Aluno excluído com sucesso.')
      navigate({ to: '/students' })
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível excluir o aluno.')
    },
  })
}

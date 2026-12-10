import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { cadastrarProjeto, fetchProjetos } from './api'

export function useProjects() {
  return useQuery({
    queryKey: ['projetos'],
    queryFn: fetchProjetos,
  })
}

export function useCadastrarProjeto() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: cadastrarProjeto,
    // O retorno faz a mutation esperar a lista atualizada, pra quem seleciona o projeto
    // recém-criado já encontrá-lo entre as opções.
    onSuccess: () => {
      toast.success('Projeto cadastrado com sucesso.')
      return queryClient.invalidateQueries({ queryKey: ['projetos'] })
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Não foi possível cadastrar o projeto.')
    },
  })
}

import type { StatusEmprestimo } from '@/features/loans/types'

// Um equipamento atualmente emprestado ao aluno (unidades do mesmo equipamento no mesmo
// empréstimo são agrupadas em quantidade).
export interface EquipamentoEmprestadoAluno {
  id: string
  equipamentoId: string
  equipamentoNome: string
  quantidade: number
  dataRetirada: string
  previsaoDevolucao: string
  status: StatusEmprestimo
}

export interface AlunoLista {
  id: string
  nome: string
  matricula: string
  email: string
  telefone: string
  confiabilidade: number
  // Professor do empréstimo mais recente do aluno; nulo se ele nunca pegou nada emprestado.
  professor: string | null
  emAtraso: boolean
}

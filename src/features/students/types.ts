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

export interface AlunoDetalhe {
  id: string
  nome: string
  matricula: string
  email: string
  telefone: string
  confiabilidade: number
}

export type TipoEventoHistoricoAluno = 'RETIRADA' | 'DEVOLUCAO'

export interface EventoHistoricoAluno {
  id: string
  tipo: TipoEventoHistoricoAluno
  data: string
  equipamentoId: string
  equipamentoNome: string
  professor: string
  quantidade: number
  // Condição do equipamento na devolução; nulo para eventos de RETIRADA.
  condicaoDevolucao: string | null
}

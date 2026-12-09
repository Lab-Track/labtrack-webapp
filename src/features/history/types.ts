import type { TipoMovimentacaoEquipamento } from '@/features/equipment/types'

export interface MovimentacaoHistorico {
  id: string
  tipo: TipoMovimentacaoEquipamento
  data: string
  equipamentoId: string
  equipamentoNome: string
  equipamentoCodigo: string
  aluno: string
  professor: string | null
  quantidade: number
}

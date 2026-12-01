export type TipoAlerta = 'ATRASO' | 'MANUTENCAO' | 'PROXIMA'

export interface AlertaItem {
  id: string
  tipo: TipoAlerta
  titulo: string
  descricao: string
  // Só alertas de atraso têm ação de notificar; o aluno é quem recebe a notificação.
  alunoNome: string | null
}

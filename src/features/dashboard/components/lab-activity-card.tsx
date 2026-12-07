import { Card } from '@/components/ui/card'
import type { Emprestimo } from '@/features/loans/types'

const DIAS_JANELA = 7

function ultimosDias(quantidade: number): Date[] {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  return Array.from({ length: quantidade }, (_, index) => {
    const dia = new Date(hoje)
    dia.setDate(dia.getDate() - (quantidade - 1 - index))
    return dia
  })
}

function mesmodia(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function LabActivityCard({ emprestimos }: { emprestimos: Emprestimo[] }) {
  const dias = ultimosDias(DIAS_JANELA)
  const contagemPorDia = dias.map(
    (dia) => emprestimos.filter((item) => mesmodia(new Date(item.dataSaida), dia)).length
  )
  const total = contagemPorDia.reduce((soma, valor) => soma + valor, 0)
  const maximo = Math.max(1, ...contagemPorDia)

  return (
    <Card className="gap-3 p-[17px]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Atividade do laboratório</h2>
        <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          Últimos 7 dias
        </span>
      </div>
      <p className="text-2xl font-bold text-foreground">{total}</p>
      <p className="text-sm text-muted-foreground">
        Empréstimos em andamento retirados neste período
      </p>

      <div className="mt-2 flex h-20 items-end gap-2">
        {contagemPorDia.map((quantidade, index) => (
          <div key={dias[index].toISOString()} className="flex flex-1 flex-col items-center gap-1">
            <div
              className="w-full rounded-t-sm bg-primary"
              style={{ height: `${Math.max(4, (quantidade / maximo) * 64)}px` }}
              title={`${quantidade} empréstimo(s)`}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        {dias.map((dia) => (
          <span key={dia.toISOString()}>
            {dia.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
          </span>
        ))}
      </div>
    </Card>
  )
}

import { Bell } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useAlertas } from '../use-alerts'
import { ALERT_VISUALS } from '../alert-visuals'

export function AlertsPage() {
  const { isPending, alertas } = useAlertas()

  function notificarAluno(nome: string) {
    toast(`Notificações ainda não estão disponíveis. (${nome})`)
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <Card className="p-[17px]">
        {isPending ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Carregando alertas...
          </p>
        ) : alertas.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-2 py-10 text-center text-sm text-muted-foreground">
            <Bell className="size-6" />
            Nenhum alerta no momento.
          </div>
        ) : (
          alertas.map((alerta, index) => {
            const visual = ALERT_VISUALS[alerta.tipo]
            return (
              <div
                key={alerta.id}
                className={`flex items-center gap-3 py-3.5 ${index < alertas.length - 1 ? 'border-b border-border' : ''}`}
              >
                <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${visual.iconClassName}`}>
                  <visual.icon className="size-4" />
                </div>
                <div className="flex flex-1 flex-col gap-0.5">
                  <p className="text-sm font-semibold text-foreground">{alerta.titulo}</p>
                  <p className="text-sm text-muted-foreground">{alerta.descricao}</p>
                </div>
                {alerta.tipo === 'ATRASO' && alerta.alunoNome ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => notificarAluno(alerta.alunoNome!)}
                  >
                    <Bell className="icon-ring size-3.5" />
                    Notificar aluno
                  </Button>
                ) : null}
              </div>
            )
          })
        )}
      </Card>
    </div>
  )
}

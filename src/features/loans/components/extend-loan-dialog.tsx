import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CalendarClock } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { formatDate } from '@/lib/utils'
import type { Emprestimo } from '../types'
import { useAtualizarEmprestimo } from '../use-loans'

// <input type="date"> trabalha com 'YYYY-MM-DD' no fuso local (toISOString usaria UTC).
function paraInputDate(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

function diaSeguinte(dataIso: string): string {
  const data = new Date(dataIso)
  data.setDate(data.getDate() + 1)
  return paraInputDate(data)
}

const prorrogarSchema = z.object({
  previsaoDevolucao: z.string().min(1, 'Informe a nova data de devolução'),
  motivo: z.string().optional(),
})

type ProrrogarForm = z.infer<typeof prorrogarSchema>

export function ExtendLoanDialog({
  emprestimo,
  onOpenChange,
}: {
  emprestimo: Emprestimo | null
  onOpenChange: (open: boolean) => void
}) {
  const mutation = useAtualizarEmprestimo()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProrrogarForm>({
    resolver: zodResolver(prorrogarSchema),
    defaultValues: { previsaoDevolucao: '', motivo: '' },
  })

  useEffect(() => {
    if (emprestimo) {
      reset({
        previsaoDevolucao: diaSeguinte(emprestimo.previsaoDevolucao),
        motivo: emprestimo.observacoes ?? '',
      })
    }
  }, [emprestimo, reset])

  if (!emprestimo) return null

  async function onSubmit(data: ProrrogarForm) {
    await mutation.mutateAsync({
      id: emprestimo!.id,
      professorId: emprestimo!.professorId,
      previsaoDevolucao: data.previsaoDevolucao,
      observacoes: data.motivo?.trim() || null,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open onOpenChange={onOpenChange} modal={false}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Prorrogar empréstimo</DialogTitle>
          <DialogDescription>
            {emprestimo.equipamentoNome} · {emprestimo.aluno.nome} — previsão atual:{' '}
            {formatDate(emprestimo.previsaoDevolucao)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="previsaoDevolucao">Nova data de devolução prevista</Label>
            <Input
              id="previsaoDevolucao"
              type="date"
              min={diaSeguinte(emprestimo.previsaoDevolucao)}
              aria-invalid={!!errors.previsaoDevolucao}
              {...register('previsaoDevolucao')}
            />
            {errors.previsaoDevolucao && (
              <span className="text-xs text-destructive">{errors.previsaoDevolucao.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <Label htmlFor="motivo">Motivo (opcional)</Label>
            <Textarea
              id="motivo"
              placeholder="Ex: aluno solicitou mais tempo para o projeto"
              rows={3}
              {...register('motivo')}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || mutation.isPending}>
              <CalendarClock className="icon-wiggle size-4" />
              Confirmar prorrogação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

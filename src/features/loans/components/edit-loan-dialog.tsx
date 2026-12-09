import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Emprestimo } from '../types'
import { useAtualizarEmprestimo, useProfessores } from '../use-loans'

// <input type="date"> trabalha com 'YYYY-MM-DD' no fuso local (toISOString usaria UTC).
function paraInputDate(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

function amanha(): string {
  const data = new Date()
  data.setDate(data.getDate() + 1)
  return paraInputDate(data)
}

const editarEmprestimoSchema = z.object({
  professorId: z.string().min(1, 'Selecione o professor responsável'),
  previsaoDevolucao: z.string().min(1, 'Informe a previsão de devolução'),
  observacoes: z.string().optional(),
})

type EditarEmprestimoForm = z.infer<typeof editarEmprestimoSchema>

export function EditLoanDialog({
  emprestimo,
  onOpenChange,
}: {
  emprestimo: Emprestimo | null
  onOpenChange: (open: boolean) => void
}) {
  const mutation = useAtualizarEmprestimo()
  const professoresQuery = useProfessores()

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditarEmprestimoForm>({
    resolver: zodResolver(editarEmprestimoSchema),
    defaultValues: { professorId: '', previsaoDevolucao: '', observacoes: '' },
  })

  useEffect(() => {
    if (emprestimo) {
      reset({
        professorId: emprestimo.professorId,
        previsaoDevolucao: paraInputDate(new Date(emprestimo.previsaoDevolucao)),
        observacoes: emprestimo.observacoes ?? '',
      })
    }
  }, [emprestimo, reset])

  if (!emprestimo) return null

  async function onSubmit(data: EditarEmprestimoForm) {
    await mutation.mutateAsync({
      id: emprestimo!.id,
      professorId: data.professorId,
      previsaoDevolucao: data.previsaoDevolucao,
      observacoes: data.observacoes?.trim() || null,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open onOpenChange={onOpenChange} modal={false}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar empréstimo</DialogTitle>
          <DialogDescription>
            {emprestimo.equipamentoNome} · atualize os dados deste empréstimo em andamento.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Label>Aluno</Label>
            <Input value={emprestimo.aluno.nome} disabled />
          </div>

          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-1">
              <Label>Professor responsável</Label>
              <Controller
                control={control}
                name="professorId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          professoresQuery.isPending
                            ? 'Carregando professores...'
                            : 'Selecione o professor'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {professoresQuery.data?.map((professor) => (
                        <SelectItem key={professor.id} value={professor.id}>
                          {professor.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.professorId && (
                <span className="text-xs text-destructive">{errors.professorId.message}</span>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-1">
              <Label htmlFor="previsaoDevolucao">Devolução prevista</Label>
              <Input
                id="previsaoDevolucao"
                type="date"
                min={amanha()}
                aria-invalid={!!errors.previsaoDevolucao}
                {...register('previsaoDevolucao')}
              />
              {errors.previsaoDevolucao && (
                <span className="text-xs text-destructive">
                  {errors.previsaoDevolucao.message}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              placeholder="Ex: prorrogado a pedido do professor"
              rows={3}
              {...register('observacoes')}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || mutation.isPending}>
              <Check className="icon-pop size-4" />
              Salvar alterações
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

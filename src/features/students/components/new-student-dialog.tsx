import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCriarAluno } from '../use-student-list'

const novoAlunoSchema = z.object({
  nome: z.string().min(1, 'Informe o nome do aluno'),
  matricula: z.string().min(1, 'Informe a matrícula'),
  email: z.string().min(1, 'Informe o e-mail').email('E-mail inválido'),
  telefone: z.string().optional(),
})

type NovoAlunoForm = z.infer<typeof novoAlunoSchema>

const formDefaultValues = (): NovoAlunoForm => ({
  nome: '',
  matricula: '',
  email: '',
  telefone: '',
})

export function NewStudentDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const mutation = useCriarAluno()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NovoAlunoForm>({
    resolver: zodResolver(novoAlunoSchema),
    defaultValues: formDefaultValues(),
  })

  useEffect(() => {
    if (!open) reset(formDefaultValues())
  }, [open, reset])

  async function onSubmit(data: NovoAlunoForm) {
    await mutation.mutateAsync({
      nome: data.nome,
      matricula: data.matricula,
      email: data.email,
      telefone: data.telefone || undefined,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cadastrar aluno</DialogTitle>
          <DialogDescription>Nome, matrícula e dados de contato.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Label>Nome do aluno</Label>
            <Input placeholder="Ex: Ana Souza" aria-invalid={!!errors.nome} {...register('nome')} />
            {errors.nome && <span className="text-xs text-destructive">{errors.nome.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <Label>Matrícula</Label>
            <Input
              placeholder="Ex: 2021045123"
              aria-invalid={!!errors.matricula}
              {...register('matricula')}
            />
            {errors.matricula && (
              <span className="text-xs text-destructive">{errors.matricula.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <Label>E-mail</Label>
            <Input
              type="email"
              placeholder="aluno@aluno.ifma.edu.br"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            {errors.email && <span className="text-xs text-destructive">{errors.email.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <Label>Telefone (opcional)</Label>
            <Input placeholder="(98) 99876-5432" {...register('telefone')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || mutation.isPending}>
              Cadastrar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

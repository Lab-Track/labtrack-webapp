import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Professor } from '@/features/loans/types'
import { useCadastrarProfessor, useProfessores } from '@/features/loans/use-loans'
import { useCadastrarProjeto } from '../use-projects'
import type { Projeto } from '../types'

const novoProjetoSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome do projeto').max(255, 'Use até 255 caracteres'),
  professorId: z.string().min(1, 'Selecione o professor responsável'),
})

type NovoProjetoForm = z.infer<typeof novoProjetoSchema>

const novoProfessorSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome do professor').max(255, 'Use até 255 caracteres'),
  email: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail')
    .max(255, 'Use até 255 caracteres')
    .email('E-mail inválido'),
})

type NovoProfessorForm = z.infer<typeof novoProfessorSchema>

export function NewProjectDialog({
  open,
  onOpenChange,
  nomeInicial = '',
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Nome já preenchido ao abrir a partir de uma linha do CSV com projeto não encontrado.
  nomeInicial?: string
  onCreated?: (projeto: Projeto) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {/* Remonta a cada abertura, zerando os campos. */}
        {open ? (
          <NewProjectForm
            nomeInicial={nomeInicial}
            onClose={() => onOpenChange(false)}
            onCreated={onCreated}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function NewProjectForm({
  nomeInicial,
  onClose,
  onCreated,
}: {
  nomeInicial: string
  onClose: () => void
  onCreated?: (projeto: Projeto) => void
}) {
  const mutation = useCadastrarProjeto()
  const professoresQuery = useProfessores()
  const professores = professoresQuery.data ?? []
  const [novoProfessorAberto, setNovoProfessorAberto] = useState(false)

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<NovoProjetoForm>({
    resolver: zodResolver(novoProjetoSchema),
    defaultValues: { nome: nomeInicial, professorId: '' },
  })

  function onSubmit(data: NovoProjetoForm) {
    mutation.mutate(data, {
      onSuccess: (projeto) => {
        onCreated?.(projeto)
        onClose()
      },
    })
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Cadastrar projeto</DialogTitle>
        <DialogDescription>Nome do projeto e professor responsável.</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor="projeto-nome">Nome do projeto</Label>
          <Input
            id="projeto-nome"
            placeholder="Ex: Robótica Educacional"
            aria-invalid={!!errors.nome}
            {...register('nome')}
          />
          {errors.nome && <span className="text-xs text-destructive">{errors.nome.message}</span>}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <Label htmlFor="projeto-professor">Professor responsável</Label>
            {novoProfessorAberto ? null : (
              <button
                type="button"
                onClick={() => setNovoProfessorAberto(true)}
                className="cursor-pointer text-xs text-primary hover:underline"
              >
                Cadastrar professor
              </button>
            )}
          </div>
          <Controller
            control={control}
            name="professorId"
            render={({ field }) => (
              <Select
                value={field.value}
                // Dentro de um <form>, o Radix emite '' quando o valor muda junto com a lista de
                // opções (professor recém-criado), o que apagaria a seleção.
                onValueChange={(value) => {
                  if (value) field.onChange(value)
                }}
              >
                <SelectTrigger
                  id="projeto-professor"
                  className="w-full"
                  aria-invalid={!!errors.professorId}
                >
                  <SelectValue
                    placeholder={professoresQuery.isPending ? 'Carregando...' : 'Selecione o professor'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {professores.map((professor) => (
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
          {professoresQuery.isError ? (
            <span className="text-xs text-destructive">
              Não foi possível carregar os professores.
            </span>
          ) : professoresQuery.isSuccess && professores.length === 0 ? (
            <span className="text-xs text-muted-foreground">Nenhum professor cadastrado.</span>
          ) : null}
        </div>

        {novoProfessorAberto ? (
          <NewProfessorFields
            onCancel={() => setNovoProfessorAberto(false)}
            onCreated={(professor) => {
              setValue('professorId', professor.id, { shouldValidate: true })
              setNovoProfessorAberto(false)
            }}
          />
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Salvando...' : 'Cadastrar projeto'}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

// Fica dentro do <form> do projeto, então não pode ser outro <form>: o envio é pelo botão ou pelo
// Enter nos campos (que, sem o preventDefault, enviaria o projeto).
function NewProfessorFields({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: (professor: Professor) => void
}) {
  const mutation = useCadastrarProfessor()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NovoProfessorForm>({
    resolver: zodResolver(novoProfessorSchema),
    defaultValues: { nome: '', email: '' },
  })

  const salvar = handleSubmit((data) => mutation.mutate(data, { onSuccess: onCreated }))

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (!mutation.isPending) void salvar()
  }

  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-3">
      <legend className="px-1 text-xs font-semibold text-muted-foreground">Novo professor</legend>
      <div className="flex flex-col gap-1">
        <Label htmlFor="professor-nome">Nome do professor</Label>
        <Input
          id="professor-nome"
          autoFocus
          placeholder="Ex: Ana Pereira"
          aria-invalid={!!errors.nome}
          onKeyDown={handleKeyDown}
          {...register('nome')}
        />
        {errors.nome && <span className="text-xs text-destructive">{errors.nome.message}</span>}
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="professor-email">E-mail</Label>
        <Input
          id="professor-email"
          inputMode="email"
          placeholder="professor@ifma.edu.br"
          aria-invalid={!!errors.email}
          onKeyDown={handleKeyDown}
          {...register('email')}
        />
        {errors.email && <span className="text-xs text-destructive">{errors.email.message}</span>}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="button" size="sm" disabled={mutation.isPending} onClick={() => void salvar()}>
          {mutation.isPending ? 'Salvando...' : 'Salvar professor'}
        </Button>
      </div>
    </fieldset>
  )
}

import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Camera } from 'lucide-react'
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
import { useCriarEquipamento } from '../use-equipment'
import type { StatusEquipamento } from '../types'
import { CategoryField } from './category-field'

// Estados iniciais possíveis ao cadastrar — DANIFICADO e EMPRESTADO não fazem
// sentido pra um equipamento que acabou de entrar no laboratório.
const ESTADOS_INICIAIS: { value: StatusEquipamento; label: string }[] = [
  { value: 'DISPONIVEL', label: 'Disponível' },
  { value: 'MANUTENCAO', label: 'Manutenção' },
  { value: 'INATIVO', label: 'Inativo' },
]

const novoEquipamentoSchema = z.object({
  nome: z.string().min(1, 'Informe o nome do equipamento'),
  laboratorio: z.string().min(1, 'Informe a localização'),
  categoria: z.string(),
  quantidade: z.number().min(1, 'Informe ao menos 1 unidade'),
  status: z.enum(['DISPONIVEL', 'MANUTENCAO', 'INATIVO']),
  foto: z.instanceof(File, {
    message: 'A foto de identificação é obrigatória',
  }),
})

type NovoEquipamentoForm = z.infer<typeof novoEquipamentoSchema>

const formDefaultValues = (): Omit<NovoEquipamentoForm, 'foto'> => ({
  nome: '',
  laboratorio: '',
  categoria: '',
  quantidade: 1,
  status: 'DISPONIVEL',
})

export function NewEquipmentDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const mutation = useCriarEquipamento()

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NovoEquipamentoForm>({
    resolver: zodResolver(novoEquipamentoSchema),
    defaultValues: formDefaultValues(),
  })

  useEffect(() => {
    if (!open) reset(formDefaultValues())
  }, [open, reset])

  const foto = watch('foto')

  async function onSubmit(data: NovoEquipamentoForm) {
    await mutation.mutateAsync(data)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cadastrar equipamento</DialogTitle>
          <DialogDescription>Nome, foto de identificação e estado inicial.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Label>Nome do equipamento</Label>
            <Input placeholder="Ex: Arduino Uno R3" aria-invalid={!!errors.nome} {...register('nome')} />
            {errors.nome && <span className="text-xs text-destructive">{errors.nome.message}</span>}
          </div>

          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-1">
              <Label>Localização</Label>
              <Input
                placeholder="Ex: Laboratório de Eletrônica"
                aria-invalid={!!errors.laboratorio}
                {...register('laboratorio')}
              />
              {errors.laboratorio && (
                <span className="text-xs text-destructive">{errors.laboratorio.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <Label>Quantidade</Label>
              <Input
                type="number"
                min={1}
                className="w-24"
                aria-invalid={!!errors.quantidade}
                {...register('quantidade', { valueAsNumber: true })}
              />
              {errors.quantidade && (
                <span className="text-xs text-destructive">{errors.quantidade.message}</span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <Label>Categoria</Label>
            <CategoryField control={control} name="categoria" />
          </div>

          <div className="flex flex-col gap-1">
            <Label>Estado inicial</Label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ESTADOS_INICIAIS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="flex flex-col gap-1">
            <Label>Foto de identificação</Label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-input bg-muted/40 px-3 py-2.5 text-sm">
              <Camera className="icon-pop size-5 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate">
                {foto ? `${foto.name} · ${(foto.size / 1024).toFixed(0)} KB` : 'Clique para adicionar uma foto'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) =>
                  setValue('foto', event.target.files?.[0] as File, { shouldValidate: true })
                }
              />
            </label>
            {errors.foto && <span className="text-xs text-destructive">{errors.foto.message}</span>}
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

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
import { useAtualizarEquipamento } from '../use-equipment-detail'
import { useProjects } from '../use-projects'
import type { Equipamento } from '../types'
import { CategoryField } from './category-field'

const NENHUM_PROJETO = 'none'

const editarEquipamentoSchema = z.object({
  nome: z.string().min(1, 'Informe o nome do equipamento'),
  laboratorio: z.string().min(1, 'Informe a localização'),
  categoria: z.string(),
  quantidade: z.number().min(1, 'Informe ao menos 1 unidade'),
  projetoId: z.string(),
  foto: z.instanceof(File).optional(),
})

type EditarEquipamentoForm = z.infer<typeof editarEquipamentoSchema>

function formDefaultValues(equipamento: Equipamento): EditarEquipamentoForm {
  return {
    nome: equipamento.nome,
    laboratorio: equipamento.laboratorio,
    categoria: equipamento.categoria === 'Sem categoria' ? '' : equipamento.categoria,
    quantidade: equipamento.qtdTotal,
    projetoId: equipamento.projeto?.id ?? NENHUM_PROJETO,
  }
}

export function EditEquipmentDialog({
  open,
  onOpenChange,
  equipamento,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  equipamento: Equipamento
}) {
  const mutation = useAtualizarEquipamento(equipamento.id)
  const projectsQuery = useProjects()

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditarEquipamentoForm>({
    resolver: zodResolver(editarEquipamentoSchema),
    defaultValues: formDefaultValues(equipamento),
  })

  useEffect(() => {
    if (open) reset(formDefaultValues(equipamento))
  }, [open, equipamento, reset])

  const foto = watch('foto')

  async function onSubmit(data: EditarEquipamentoForm) {
    await mutation.mutateAsync({
      nome: data.nome,
      laboratorio: data.laboratorio,
      categoria: data.categoria,
      quantidade: data.quantidade,
      projetoId: data.projetoId === NENHUM_PROJETO ? null : data.projetoId,
      foto: data.foto ?? null,
      fotoAtualUrl: equipamento.fotoUrl,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar equipamento</DialogTitle>
          <DialogDescription>
            Atualize os dados cadastrais. Para trocar o status, use a Zona de risco.
          </DialogDescription>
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
            <Label>Projeto vinculado</Label>
            <Controller
              control={control}
              name="projetoId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NENHUM_PROJETO}>Nenhum</SelectItem>
                    {(projectsQuery.data ?? []).map((projeto) => (
                      <SelectItem key={projeto.id} value={projeto.id}>
                        {projeto.nome}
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
                {foto ? `${foto.name} · ${(foto.size / 1024).toFixed(0)} KB` : 'Clique para substituir a foto atual'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) =>
                  setValue('foto', event.target.files?.[0], { shouldValidate: true })
                }
              />
            </label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || mutation.isPending}>
              Salvar alterações
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

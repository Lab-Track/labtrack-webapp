import { useState } from 'react'
import { Controller } from 'react-hook-form'
import type { Control, FieldValues, Path } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// Categorias já usadas no catálogo (seeds da API e mocks do web) — o backend aceita
// qualquer texto (coluna livre, sem enum), então esta lista é só uma convenção da UI
// pra evitar que a mesma categoria vire várias strings diferentes por digitação.
export const CATEGORIAS_EQUIPAMENTO = [
  'Microcontrolador',
  'Placa de desenvolvimento',
  'Módulo',
  'Sensor',
  'Instrumento de medição',
  'Fonte de alimentação',
  'Acessório',
  'Kit',
] as const

const SEM_CATEGORIA = 'sem-categoria'
const OUTRA_CATEGORIA = 'outra'

function isCategoriaConhecida(valor: string): boolean {
  return (CATEGORIAS_EQUIPAMENTO as readonly string[]).includes(valor)
}

function CategoryFieldInner({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const [modoOutra, setModoOutra] = useState(() => !!value && !isCategoriaConhecida(value))

  if (modoOutra) {
    return (
      <div className="flex gap-2">
        <Input
          placeholder="Nome da nova categoria"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setModoOutra(false)
            onChange('')
          }}
        >
          Cancelar
        </Button>
      </div>
    )
  }

  return (
    <Select
      value={value ? (isCategoriaConhecida(value) ? value : OUTRA_CATEGORIA) : SEM_CATEGORIA}
      onValueChange={(novoValor) => {
        if (novoValor === OUTRA_CATEGORIA) {
          setModoOutra(true)
          onChange('')
          return
        }
        onChange(novoValor === SEM_CATEGORIA ? '' : novoValor)
      }}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Sem categoria" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={SEM_CATEGORIA}>Sem categoria</SelectItem>
        {CATEGORIAS_EQUIPAMENTO.map((categoria) => (
          <SelectItem key={categoria} value={categoria}>
            {categoria}
          </SelectItem>
        ))}
        <SelectItem value={OUTRA_CATEGORIA}>Outra categoria...</SelectItem>
      </SelectContent>
    </Select>
  )
}

export function CategoryField<TFieldValues extends FieldValues>({
  control,
  name,
}: {
  control: Control<TFieldValues>
  name: Path<TFieldValues>
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <CategoryFieldInner value={(field.value as string) ?? ''} onChange={field.onChange} />
      )}
    />
  )
}

import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export interface StudentFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  total: number
  onNewStudent: () => void
}

export function StudentFilters({
  search,
  onSearchChange,
  total,
  onNewStudent,
}: StudentFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border px-6 py-4">
      <div className="relative min-w-64 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Buscar por nome ou matrícula"
          className="h-10 rounded-full pl-8"
        />
      </div>

      <span className="rounded-full border border-border bg-muted px-3 py-2 text-sm font-medium text-muted-foreground">
        {total} aluno{total === 1 ? '' : 's'}
      </span>

      <Button
        type="button"
        className="ml-auto h-11 px-5 text-base"
        size="lg"
        onClick={onNewStudent}
      >
        + Novo aluno
      </Button>
    </div>
  )
}

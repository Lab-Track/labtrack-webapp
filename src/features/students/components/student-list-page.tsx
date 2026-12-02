import { useMemo, useState } from 'react'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { useAlunosList } from '../use-student-list'
import { NewStudentDialog } from './new-student-dialog'
import { StudentFilters } from './student-filters'
import { StudentTable } from './student-table'

export function StudentListPage() {
  const [search, setSearch] = useState('')
  const [newStudentOpen, setNewStudentOpen] = useState(false)
  const debouncedSearch = useDebouncedValue(search, 300)

  const filters = useMemo(() => ({ search: debouncedSearch }), [debouncedSearch])
  const alunosQuery = useAlunosList(filters)

  const alunos = alunosQuery.data?.pages.flatMap((page) => page.items) ?? []
  const total = alunosQuery.data?.pages[0]?.total ?? 0

  return (
    <div className="flex flex-1 flex-col">
      <StudentFilters
        search={search}
        onSearchChange={setSearch}
        total={total}
        onNewStudent={() => setNewStudentOpen(true)}
      />

      <StudentTable
        alunos={alunos}
        isLoading={alunosQuery.isPending}
        isFetchingNextPage={alunosQuery.isFetchingNextPage}
        hasNextPage={alunosQuery.hasNextPage ?? false}
        onLoadMore={alunosQuery.fetchNextPage}
      />

      <NewStudentDialog open={newStudentOpen} onOpenChange={setNewStudentOpen} />
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AlunoLista } from '../types'

function confiabilidadeCor(valor: number): string {
  if (valor >= 90) return '#178A4C'
  if (valor >= 50) return '#B4740E'
  return '#D6293E'
}

function ConfiabilidadeBar({ valor }: { valor: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.max(0, Math.min(100, valor))}%`, backgroundColor: confiabilidadeCor(valor) }}
        />
      </div>
      <span className="text-sm font-bold text-foreground">{valor}%</span>
    </div>
  )
}

function SituacaoBadge({ emAtraso }: { emAtraso: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        emAtraso ? 'bg-[#FDE2E5] text-[#D6293E]' : 'bg-[#DCFCE7] text-[#178A4C]'
      )}
    >
      <span className={cn('size-1.5 rounded-full', emAtraso ? 'bg-[#D6293E]' : 'bg-[#178A4C]')} />
      {emAtraso ? 'Em atraso' : 'Em dia'}
    </span>
  )
}

export interface StudentTableProps {
  alunos: AlunoLista[]
  isLoading: boolean
  isFetchingNextPage: boolean
  hasNextPage: boolean
  onLoadMore: () => void
}

export function StudentTable({
  alunos,
  isLoading,
  isFetchingNextPage,
  hasNextPage,
  onLoadMore,
}: StudentTableProps) {
  const navigate = useNavigate()
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) onLoadMore()
      },
      { rootMargin: '200px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, onLoadMore])

  if (isLoading) {
    return <p className="p-6 text-sm text-muted-foreground">Carregando alunos...</p>
  }

  if (alunos.length === 0) {
    return <p className="p-6 text-sm text-muted-foreground">Nenhum aluno encontrado.</p>
  }

  return (
    <div className="flex flex-col gap-2 p-6">
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[800px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs font-semibold tracking-wide text-muted-foreground">
              <th className="px-4 py-3 font-semibold">Matrícula</th>
              <th className="px-4 py-3 font-semibold">Aluno</th>
              <th className="px-4 py-3 font-semibold">Contato</th>
              <th className="px-4 py-3 font-semibold">Professor</th>
              <th className="px-4 py-3 font-semibold">Confiabilidade</th>
              <th className="px-4 py-3 font-semibold">Situação</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {alunos.map((aluno) => (
              <tr key={aluno.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-semibold text-foreground">{aluno.matricula}</td>
                <td className="px-4 py-3 text-foreground">{aluno.nome}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col">
                    <span className="text-foreground">{aluno.email}</span>
                    <span className="text-xs text-muted-foreground">{aluno.telefone}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{aluno.professor ?? '—'}</td>
                <td className="px-4 py-3">
                  <ConfiabilidadeBar valor={aluno.confiabilidade} />
                </td>
                <td className="px-4 py-3">
                  <SituacaoBadge emAtraso={aluno.emAtraso} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate({ to: '/students/$matricula', params: { matricula: aluno.matricula } })
                    }
                  >
                    Ver perfil
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasNextPage ? (
        <div ref={sentinelRef} className="flex justify-center py-2 text-sm text-muted-foreground">
          {isFetchingNextPage ? 'Carregando mais...' : ''}
        </div>
      ) : null}
    </div>
  )
}

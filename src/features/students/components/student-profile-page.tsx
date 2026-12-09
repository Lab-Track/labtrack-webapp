import { useEffect, useRef } from 'react'
import { ArrowLeft, PackageCheck, RotateCcw } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Card } from '@/components/ui/card'
import { cn, formatDate, formatDateTime } from '@/lib/utils'
import { LoanStatusBadge } from '@/features/loans/components/loan-status-badge'
import { AlunoNaoEncontradoError } from '../api'
import { useAlunoDetalhe, useEmprestimosAtivosDoAluno, useHistoricoAluno } from '../use-student-loans'
import { StudentDangerZone } from './student-danger-zone'

function confiabilidadeCor(valor: number): string {
  if (valor >= 90) return '#178A4C'
  if (valor >= 50) return '#B4740E'
  return '#D6293E'
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/)
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return `${primeira}${ultima}`.toUpperCase()
}

export function StudentProfilePage({ matricula }: { matricula: string }) {
  const navigate = useNavigate()
  const detalheQuery = useAlunoDetalhe(matricula)
  const ativosQuery = useEmprestimosAtivosDoAluno(matricula)
  const historicoQuery = useHistoricoAluno(matricula)
  const sentinelRef = useRef<HTMLDivElement>(null)

  function abrirEquipamento(id: string) {
    navigate({ to: '/equipment/$id', params: { id } })
  }

  const emprestimosAtivos = ativosQuery.data ?? []
  const historico = historicoQuery.data?.pages.flatMap((page) => page.items) ?? []
  const totalEmprestimos = historico.filter((evento) => evento.tipo === 'RETIRADA').length
  const emAtraso = emprestimosAtivos.some((item) => item.status === 'ATRASADO')
  const professorAtual = historico[0]?.professor ?? '—'

  const naoEncontrado =
    detalheQuery.error instanceof AlunoNaoEncontradoError ||
    ativosQuery.error instanceof AlunoNaoEncontradoError

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !historicoQuery.hasNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !historicoQuery.isFetchingNextPage) {
          historicoQuery.fetchNextPage()
        }
      },
      { rootMargin: '200px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [historicoQuery.hasNextPage, historicoQuery.isFetchingNextPage, historicoQuery.fetchNextPage])

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <Link
        to="/students"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="icon-nudge-left size-4" />
        Voltar para Alunos
      </Link>

      {naoEncontrado ? (
        <Card className="p-6">
          <p className="text-center text-sm text-muted-foreground">
            Aluno não encontrado para a matrícula {matricula}.
          </p>
        </Card>
      ) : (
        <>
          <Card className="flex-row items-center gap-3 p-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
              {iniciais(detalheQuery.data?.nome ?? '')}
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground">
                {detalheQuery.data?.nome ?? 'Carregando...'}
              </h1>
              <p className="text-sm text-muted-foreground">
                Matrícula {matricula} · {professorAtual}
              </p>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="gap-2 p-4">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Confiabilidade
              </p>
              {detalheQuery.data ? (
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(0, Math.min(100, detalheQuery.data.confiabilidade))}%`,
                        backgroundColor: confiabilidadeCor(detalheQuery.data.confiabilidade),
                      }}
                    />
                  </div>
                  <span className="text-lg font-bold text-foreground">
                    {detalheQuery.data.confiabilidade}%
                  </span>
                </div>
              ) : (
                <span className="text-lg font-bold text-muted-foreground">—</span>
              )}
            </Card>

            <Card className="gap-2 p-4">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Empréstimos realizados
              </p>
              <span className="text-lg font-bold text-foreground">{totalEmprestimos}</span>
            </Card>

            <Card className="gap-2 p-4">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Situação
              </p>
              <span
                className={cn(
                  'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                  emAtraso ? 'bg-[#FDE2E5] text-[#D6293E]' : 'bg-[#DCFCE7] text-[#178A4C]'
                )}
              >
                <span className={cn('size-1.5 rounded-full', emAtraso ? 'bg-[#D6293E]' : 'bg-[#178A4C]')} />
                {emAtraso ? 'Em atraso' : 'Em dia'}
              </span>
            </Card>
          </div>

          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Equipamentos emprestados atualmente
            </h2>

            {ativosQuery.isFetching ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Buscando empréstimos...
              </p>
            ) : ativosQuery.isError ? (
              <p className="px-2 py-6 text-center text-sm text-destructive">
                Não foi possível buscar os empréstimos. Tente novamente.
              </p>
            ) : emprestimosAtivos.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Este aluno não tem empréstimos ativos.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs font-semibold tracking-wide text-muted-foreground">
                      <th className="px-2 py-2 font-semibold">Equipamento</th>
                      <th className="px-2 py-2 font-semibold">Qtd</th>
                      <th className="px-2 py-2 font-semibold">Retirada</th>
                      <th className="px-2 py-2 font-semibold">Previsão de devolução</th>
                      <th className="px-2 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {emprestimosAtivos.map((item) => (
                      <tr
                        key={item.id}
                        tabIndex={0}
                        onClick={() => abrirEquipamento(item.equipamentoId)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') abrirEquipamento(item.equipamentoId)
                        }}
                        className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/50"
                      >
                        <td className="px-2 py-3 font-semibold text-foreground">
                          {item.equipamentoNome}
                        </td>
                        <td className="px-2 py-3">{item.quantidade}</td>
                        <td className="px-2 py-3 whitespace-nowrap text-muted-foreground">
                          {formatDateTime(item.dataRetirada)}
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-muted-foreground">
                          {formatDate(item.previsaoDevolucao)}
                        </td>
                        <td className="px-2 py-3">
                          <LoanStatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">Histórico do aluno</h2>

            {historicoQuery.isPending ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Carregando histórico...
              </p>
            ) : historicoQuery.isError ? (
              <p className="px-2 py-6 text-center text-sm text-destructive">
                Não foi possível buscar o histórico. Tente novamente.
              </p>
            ) : historico.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Este aluno ainda não tem empréstimos registrados.
              </p>
            ) : (
              <div className="flex flex-col">
                {historico.map((evento, index) => (
                  <div
                    key={evento.id}
                    className={cn(
                      'flex items-start gap-3 py-3',
                      index < historico.length - 1 && 'border-b border-border'
                    )}
                  >
                    <div
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-full',
                        evento.tipo === 'RETIRADA'
                          ? 'bg-[#EDEEFF] text-[#6C5CE7]'
                          : 'bg-[#DCFCE7] text-[#178A4C]'
                      )}
                    >
                      {evento.tipo === 'RETIRADA' ? (
                        <PackageCheck className="size-4" />
                      ) : (
                        <RotateCcw className="size-4" />
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(evento.data)}
                      </span>
                      <span className="text-sm font-semibold text-foreground">
                        {evento.tipo === 'RETIRADA' ? 'Empréstimo realizado' : 'Devolução realizada'}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {evento.equipamentoNome} · {evento.quantidade} unidade
                        {evento.quantidade > 1 ? 's' : ''}
                        {evento.condicaoDevolucao ? ` · ${evento.condicaoDevolucao}` : ''}
                      </span>
                    </div>
                  </div>
                ))}
                {historicoQuery.hasNextPage ? (
                  <div ref={sentinelRef} className="py-2 text-center text-xs text-muted-foreground">
                    {historicoQuery.isFetchingNextPage ? 'Carregando mais...' : ''}
                  </div>
                ) : null}
              </div>
            )}
          </Card>

          {detalheQuery.data ? (
            <StudentDangerZone
              aluno={detalheQuery.data}
              temEmprestimoAtivo={emprestimosAtivos.length > 0}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Card } from '@/components/ui/card'
import { formatDate, formatDateTime } from '@/lib/utils'
import { LoanStatusBadge } from '@/features/loans/components/loan-status-badge'
import { AlunoNaoEncontradoError } from '../api'
import { useEmprestimosAtivosDoAluno } from '../use-student-loans'

export function StudentProfilePage({ matricula }: { matricula: string }) {
  const navigate = useNavigate()
  const query = useEmprestimosAtivosDoAluno(matricula)

  function abrirEquipamento(id: string) {
    navigate({ to: '/equipment/$id', params: { id } })
  }

  const emprestimos = query.data ?? []

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <Link
        to="/students"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Voltar para Alunos
      </Link>

      <div>
        <h1 className="text-lg font-semibold text-foreground">Perfil do aluno</h1>
        <p className="text-sm text-muted-foreground">Matrícula {matricula}</p>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold text-foreground">
          Equipamentos emprestados atualmente
        </h2>

        {query.isFetching ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Buscando empréstimos...
          </p>
        ) : query.error instanceof AlunoNaoEncontradoError ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Aluno não encontrado para a matrícula {matricula}.
          </p>
        ) : query.isError ? (
          <p className="px-2 py-6 text-center text-sm text-destructive">
            Não foi possível buscar os empréstimos. Tente novamente.
          </p>
        ) : emprestimos.length === 0 ? (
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
                {emprestimos.map((item) => (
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
    </div>
  )
}

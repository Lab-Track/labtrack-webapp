import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Package,
  RotateCcw,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { KpiCard } from '@/features/dashboard/components/kpi-card'
import type { TipoMovimentacaoEquipamento } from '@/features/equipment/types'
import { downloadCsv } from '@/lib/csv'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { cn, formatDateTime } from '@/lib/utils'
import { useHistoricoGeral } from '../use-history'
import type { MovimentacaoHistorico } from '../types'

const PAGE_SIZE = 15

const TIPO_CONFIG: Record<
  TipoMovimentacaoEquipamento,
  { label: string; text: string; background: string; Icon: typeof ArrowLeftRight }
> = {
  EMPRESTIMO: {
    label: 'Retirada',
    text: 'text-[#6C5CE7]',
    background: 'bg-[#EDEEFF]',
    Icon: ArrowLeftRight,
  },
  DEVOLUCAO: {
    label: 'Devolução',
    text: 'text-[#178A4C]',
    background: 'bg-[#DCFCE7]',
    Icon: RotateCcw,
  },
}

const TIPO_TABS: { value: TipoMovimentacaoEquipamento; label: string }[] = [
  { value: 'EMPRESTIMO', label: 'Retiradas' },
  { value: 'DEVOLUCAO', label: 'Devoluções' },
]

type Periodo = '7' | '30' | '90' | 'all'

const PERIODO_OPTIONS: { value: Periodo; label: string }[] = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: '90', label: 'Últimos 90 dias' },
  { value: 'all', label: 'Todo o período' },
]

const DAY_MS = 24 * 60 * 60 * 1000

function dentroDoPeriodo(iso: string, periodo: Periodo, agora: number): boolean {
  if (periodo === 'all') return true
  return agora - new Date(iso).getTime() <= Number(periodo) * DAY_MS
}

function exportarCsv(movimentacoes: MovimentacaoHistorico[]) {
  const header = ['Data', 'Tipo', 'Equipamento', 'Código', 'Aluno', 'Professor', 'Quantidade']
  const rows = movimentacoes.map((item) => [
    formatDateTime(item.data),
    TIPO_CONFIG[item.tipo].label,
    item.equipamentoNome,
    item.equipamentoCodigo,
    item.aluno,
    item.professor ?? '',
    item.quantidade,
  ])
  downloadCsv(`historico-labtrack-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows])
}

function TipoBadge({ tipo }: { tipo: TipoMovimentacaoEquipamento }) {
  const { label, text, background, Icon } = TIPO_CONFIG[tipo]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        background,
        text
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </span>
  )
}

export function HistoryPage() {
  const [search, setSearch] = useState('')
  const [tipo, setTipo] = useState<TipoMovimentacaoEquipamento | null>(null)
  const [periodo, setPeriodo] = useState<Periodo>('30')
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebouncedValue(search, 300)

  const historicoQuery = useHistoricoGeral()
  const historico = historicoQuery.data
  // O período é contado a partir de quando os dados foram carregados.
  const carregadoEm = historicoQuery.dataUpdatedAt

  // Movimentações do período (base dos indicadores e dos contadores das abas).
  const doPeriodo = useMemo(() => {
    return (historico ?? []).filter((item) =>
      dentroDoPeriodo(item.data, periodo, carregadoEm)
    )
  }, [historico, periodo, carregadoEm])

  const filtrados = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return doPeriodo.filter((item) => {
      if (tipo && item.tipo !== tipo) return false
      if (!term) return true
      return (
        item.equipamentoNome.toLowerCase().includes(term) ||
        item.equipamentoCodigo.toLowerCase().includes(term) ||
        item.aluno.toLowerCase().includes(term) ||
        (item.professor?.toLowerCase().includes(term) ?? false)
      )
    })
  }, [doPeriodo, tipo, debouncedSearch])

  const resumo = useMemo(() => {
    let retiradas = 0
    let devolucoes = 0
    let unidades = 0
    for (const item of doPeriodo) {
      if (item.tipo === 'EMPRESTIMO') retiradas += 1
      else devolucoes += 1
      unidades += item.quantidade
    }
    return { retiradas, devolucoes, unidades }
  }, [doPeriodo])

  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagina = filtrados.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const periodoLabel =
    PERIODO_OPTIONS.find((option) => option.value === periodo)?.label.toLowerCase() ?? ''

  function changeFilter(update: () => void) {
    update()
    setPage(1)
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={History}
          iconClassName="bg-muted text-foreground/70"
          label="Movimentações"
          value={doPeriodo.length}
          caption={periodo === 'all' ? 'Desde o início' : `Nos ${periodoLabel}`}
        />
        <KpiCard
          icon={ArrowLeftRight}
          iconClassName="bg-[#EDEEFF] text-[#6C5CE7]"
          label="Retiradas"
          value={resumo.retiradas}
          caption="Equipamentos que saíram"
        />
        <KpiCard
          icon={RotateCcw}
          iconClassName="bg-[#DCFCE7] text-[#178A4C]"
          label="Devoluções"
          value={resumo.devolucoes}
          caption="Equipamentos que voltaram"
        />
        <KpiCard
          icon={Package}
          iconClassName="bg-[#FEF3C7] text-[#B4740E]"
          label="Unidades movimentadas"
          value={resumo.unidades}
          caption="Somando retiradas e devoluções"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => changeFilter(() => setSearch(event.target.value))}
            placeholder="Buscar equipamento, aluno ou professor"
            className="h-10 rounded-full pl-8"
          />
        </div>

        <Button
          type="button"
          variant={tipo === null ? 'default' : 'outline'}
          size="lg"
          className="rounded-full"
          onClick={() => changeFilter(() => setTipo(null))}
        >
          Todas ({doPeriodo.length})
        </Button>
        {TIPO_TABS.map((tab) => (
          <Button
            key={tab.value}
            type="button"
            variant={tipo === tab.value ? 'default' : 'outline'}
            size="lg"
            className="rounded-full"
            onClick={() => changeFilter(() => setTipo(tab.value))}
          >
            {tab.label} (
            {tab.value === 'EMPRESTIMO' ? resumo.retiradas : resumo.devolucoes})
          </Button>
        ))}

        <Select
          value={periodo}
          onValueChange={(value) => changeFilter(() => setPeriodo(value as Periodo))}
        >
          <SelectTrigger className="w-44 rounded-full data-[size=default]:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIODO_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="rounded-full"
          disabled={filtrados.length === 0}
          onClick={() => exportarCsv(filtrados)}
        >
          <Download className="icon-drop size-4" />
          Exportar CSV
        </Button>
      </div>

      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between px-2">
          <h2 className="text-sm font-semibold text-foreground">Movimentações</h2>
          <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {filtrados.length} resultado{filtrados.length === 1 ? '' : 's'}
          </span>
        </div>

        {historicoQuery.isPending ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Carregando histórico...
          </p>
        ) : historicoQuery.isError ? (
          <div className="flex flex-col items-center gap-3 px-2 py-6 text-center">
            <p className="text-sm text-destructive">
              {historicoQuery.error instanceof Error
                ? historicoQuery.error.message
                : 'Não foi possível carregar o histórico.'}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => historicoQuery.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : filtrados.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Nenhuma movimentação encontrada
            {periodo === 'all' ? '.' : ` nos ${periodoLabel}.`}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold tracking-wide text-muted-foreground">
                    <th className="px-2 py-2 font-semibold">Data</th>
                    <th className="px-2 py-2 font-semibold">Tipo</th>
                    <th className="px-2 py-2 font-semibold">Equipamento</th>
                    <th className="px-2 py-2 font-semibold">Qtd</th>
                    <th className="px-2 py-2 font-semibold">Aluno</th>
                    <th className="px-2 py-2 font-semibold">Professor</th>
                  </tr>
                </thead>
                <tbody>
                  {pagina.map((item) => (
                    <tr key={item.id} className="border-b border-border last:border-0">
                      <td className="px-2 py-3 whitespace-nowrap text-muted-foreground">
                        {formatDateTime(item.data)}
                      </td>
                      <td className="px-2 py-3">
                        <TipoBadge tipo={item.tipo} />
                      </td>
                      <td className="px-2 py-3">
                        <Link
                          to="/equipment/$id"
                          params={{ id: item.equipamentoId }}
                          className="flex flex-col hover:underline"
                        >
                          <span className="font-semibold text-foreground">
                            {item.equipamentoNome}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {item.equipamentoCodigo}
                          </span>
                        </Link>
                      </td>
                      <td className="px-2 py-3">{item.quantidade}</td>
                      <td className="px-2 py-3 text-foreground">{item.aluno}</td>
                      <td className="px-2 py-3 text-muted-foreground">
                        {item.professor ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 ? (
              <div className="mt-3 flex items-center justify-between px-2">
                <span className="text-xs text-muted-foreground">
                  Página {currentPage} de {totalPages}
                </span>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    <ChevronLeft className="icon-nudge-left size-3.5" />
                    Anterior
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    Próxima
                    <ChevronRight className="icon-nudge-right size-3.5" />
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </Card>
    </div>
  )
}

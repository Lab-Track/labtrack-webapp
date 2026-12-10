import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderKanban,
  FolderPlus,
  Layers,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { downloadCsv, normalizarTexto } from '@/lib/csv'
import { cn } from '@/lib/utils'
import {
  MODELO_CSV,
  importarEquipamentos,
  lerCsvEquipamentos,
} from '../import-csv'
import type { LinhaImportacao, ModoImportacao, ResultadoImportacao } from '../import-csv'
import type { Projeto, StatusEquipamento } from '../types'
import { NewProjectDialog } from './new-project-dialog'

const STATUS_LABEL: Partial<Record<StatusEquipamento, string>> = {
  DISPONIVEL: 'Disponível',
  MANUTENCAO: 'Manutenção',
  INATIVO: 'Inativo',
}

const MODOS: {
  value: ModoImportacao
  label: string
  descricao: string
  Icon: typeof Layers
}[] = [
  {
    value: 'geral',
    label: 'Importação geral',
    descricao: 'Cada linha pode indicar o projeto na coluna "projeto" (opcional).',
    Icon: Layers,
  },
  {
    value: 'projeto',
    label: 'Por projeto',
    descricao: 'Todos os equipamentos do arquivo entram no projeto escolhido.',
    Icon: FolderKanban,
  },
]

interface ArquivoCarregado {
  nome: string
  conteudo: string
}

// Nomes de projeto citados no CSV que ainda não existem, sem repetir (a mensagem é a de import-csv.ts).
function projetosNaoEncontrados(linhas: LinhaImportacao[]): string[] {
  const nomes = new Map<string, string>()
  for (const { valores, erros } of linhas) {
    const nome = valores.projeto
    if (!nome || !erros.includes(`Projeto "${nome}" não encontrado`)) continue
    const chave = normalizarTexto(nome)
    if (!nomes.has(chave)) nomes.set(chave, nome)
  }
  return [...nomes.values()]
}

export function ImportEquipmentDialog({
  open,
  onOpenChange,
  projetos,
  projetoInicialId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  projetos: Projeto[]
  // Projeto já filtrado na página: abre direto no modo "Por projeto" com ele selecionado.
  projetoInicialId: string | null
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        {/* Remonta a cada abertura, zerando arquivo, modo e resultado. */}
        {open ? (
          <ImportEquipmentForm
            onClose={() => onOpenChange(false)}
            projetos={projetos}
            projetoInicialId={projetoInicialId}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ImportEquipmentForm({
  onClose,
  projetos,
  projetoInicialId,
}: {
  onClose: () => void
  projetos: Projeto[]
  projetoInicialId: string | null
}) {
  const queryClient = useQueryClient()
  const [modo, setModo] = useState<ModoImportacao>(projetoInicialId ? 'projeto' : 'geral')
  const [projetoId, setProjetoId] = useState<string | null>(projetoInicialId)
  const [arquivo, setArquivo] = useState<ArquivoCarregado | null>(null)
  const [fotoPadrao, setFotoPadrao] = useState<File | null>(null)
  const [importando, setImportando] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null)

  // Nome sugerido no cadastro de projeto; null = diálogo fechado.
  const [novoProjetoNome, setNovoProjetoNome] = useState<string | null>(null)

  const projetoSelecionado = projetos.find((projeto) => projeto.id === projetoId) ?? null

  const leitura = useMemo(() => {
    if (!arquivo) return null
    return lerCsvEquipamentos(arquivo.conteudo, { modo, projetoSelecionado, projetos })
  }, [arquivo, modo, projetoSelecionado, projetos])

  const linhas = leitura?.linhas ?? []
  const validas = linhas.filter((linha) => linha.equipamento !== null)
  const comErro = linhas.length - validas.length
  const precisaFotoPadrao = validas.some((linha) => !linha.equipamento?.fotoUrl)
  const projetosFaltando = projetosNaoEncontrados(linhas)
  const faltaProjeto = modo === 'projeto' && !projetoSelecionado

  const podeImportar =
    validas.length > 0 && !faltaProjeto && (!precisaFotoPadrao || fotoPadrao !== null) && !importando

  async function handleArquivo(file: File | undefined) {
    if (!file) return
    setArquivo({ nome: file.name, conteudo: await file.text() })
  }

  async function handleImportar() {
    setImportando(true)
    setProgresso(0)
    try {
      const result = await importarEquipamentos(linhas, {
        fotoPadrao,
        onProgresso: setProgresso,
      })
      setResultado(result)
      if (result.importados > 0) {
        queryClient.invalidateQueries({ queryKey: ['equipamentos'] })
        queryClient.invalidateQueries({ queryKey: ['historico'] })
        toast.success(
          `${result.importados} equipamento${result.importados === 1 ? '' : 's'} importado${result.importados === 1 ? '' : 's'}.`
        )
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível importar o arquivo.')
    } finally {
      setImportando(false)
    }
  }

  if (resultado) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Importação concluída</DialogTitle>
          <DialogDescription>
            {resultado.importados} de {validas.length} equipamento
            {validas.length === 1 ? '' : 's'} cadastrado{validas.length === 1 ? '' : 's'}
            {projetoSelecionado && modo === 'projeto' ? ` no projeto ${projetoSelecionado.nome}` : ''}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 rounded-lg bg-[#DCFCE7] px-3 py-2.5 text-sm text-[#178A4C]">
          <CheckCircle2 className="size-4 shrink-0" />
          {resultado.importados} importado{resultado.importados === 1 ? '' : 's'} com sucesso
        </div>

        {resultado.falhas.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-destructive">
              {resultado.falhas.length} linha{resultado.falhas.length === 1 ? '' : 's'} não
              {resultado.falhas.length === 1 ? ' pôde' : ' puderam'} ser cadastrada
              {resultado.falhas.length === 1 ? '' : 's'}:
            </p>
            <ul className="max-h-60 overflow-y-auto rounded-lg border border-border text-sm">
              {resultado.falhas.map((falha) => (
                <li key={falha.linha} className="border-b border-border px-3 py-2 last:border-0">
                  <span className="font-medium">Linha {falha.linha}</span> · {falha.nome}:{' '}
                  <span className="text-muted-foreground">{falha.mensagem}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" onClick={onClose}>
            Concluir
          </Button>
        </DialogFooter>
      </>
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Importar equipamentos por CSV</DialogTitle>
        <DialogDescription>
          Colunas obrigatórias: <strong>nome</strong>, <strong>laboratorio</strong> e{' '}
          <strong>quantidade</strong>. Opcionais: categoria, status (Disponível, Manutenção ou
          Inativo), projeto e foto_url.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-3 sm:grid-cols-2">
        {MODOS.map(({ value, label, descricao, Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setModo(value)}
            disabled={importando}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-left transition-colors',
              modo === value
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'border-border hover:bg-muted/50'
            )}
          >
            <Icon
              className={cn('icon-pop mt-0.5 size-5 shrink-0', modo === value ? 'text-primary' : 'text-muted-foreground')}
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">{label}</span>
              <span className="text-xs text-muted-foreground">{descricao}</span>
            </span>
          </button>
        ))}
      </div>

      {modo === 'projeto' ? (
        <div className="flex flex-col gap-1">
          <Label>Projeto</Label>
          <Select value={projetoId ?? undefined} onValueChange={setProjetoId} disabled={importando}>
            <SelectTrigger className="w-full sm:w-80">
              <SelectValue placeholder="Selecione o projeto" />
            </SelectTrigger>
            <SelectContent>
              {projetos.map((projeto) => (
                <SelectItem key={projeto.id} value={projeto.id}>
                  {projeto.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {projetos.length === 0 ? (
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              Nenhum projeto cadastrado.
              <button
                type="button"
                onClick={() => setNovoProjetoNome('')}
                className="cursor-pointer text-primary hover:underline"
              >
                Cadastrar projeto
              </button>
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <Label>Arquivo CSV</Label>
          <button
            type="button"
            onClick={() => downloadCsv('modelo-importacao-equipamentos.csv', MODELO_CSV)}
            className="inline-flex cursor-pointer items-center gap-1 text-xs text-primary hover:underline"
          >
            <Download className="icon-drop size-3.5" />
            Baixar modelo
          </button>
        </div>
        <label
          className={cn(
            'flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-input bg-muted/40 px-3 py-3 text-sm',
            importando && 'pointer-events-none opacity-60'
          )}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            handleArquivo(event.dataTransfer.files[0])
          }}
        >
          <FileSpreadsheet className="icon-lift size-5 shrink-0 text-muted-foreground" />
          <span className="flex-1 truncate">
            {arquivo ? arquivo.nome : 'Clique ou arraste um arquivo .csv aqui'}
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => {
              handleArquivo(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </label>
      </div>

      {leitura?.erroArquivo ? (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          {leitura.erroArquivo}
        </div>
      ) : null}

      {linhas.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[#178A4C]">
              {validas.length} prontas para importar
            </span>
            {comErro > 0 ? (
              <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-destructive">
                {comErro} com erro (serão ignoradas)
              </span>
            ) : null}
          </div>

          {projetosFaltando.map((nome) => (
            <div
              key={nome}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm"
            >
              <span>
                O projeto <strong>{nome}</strong> ainda não existe.
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={importando}
                onClick={() => setNovoProjetoNome(nome)}
              >
                <FolderPlus className="icon-pop size-4" />
                Cadastrar projeto
              </Button>
            </div>
          ))}

          <div className="max-h-64 overflow-auto rounded-lg border border-border">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead className="sticky top-0 bg-muted">
                <tr className="text-left text-xs font-semibold text-muted-foreground">
                  <th className="px-2 py-2">Linha</th>
                  <th className="px-2 py-2">Nome</th>
                  <th className="px-2 py-2">Localização</th>
                  <th className="px-2 py-2">Qtd</th>
                  <th className="px-2 py-2">Categoria</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Projeto</th>
                  <th className="px-2 py-2">Situação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((linha) => {
                  const equipamento = linha.equipamento
                  return (
                    <tr
                      key={linha.linha}
                      className={cn(
                        'border-t border-border align-top',
                        !equipamento && 'bg-destructive/5'
                      )}
                    >
                      <td className="px-2 py-2 text-muted-foreground">{linha.linha}</td>
                      <td className="px-2 py-2 font-medium">{linha.valores.nome || '—'}</td>
                      <td className="px-2 py-2">{linha.valores.laboratorio || '—'}</td>
                      <td className="px-2 py-2">{linha.valores.quantidade || '—'}</td>
                      <td className="px-2 py-2 text-muted-foreground">
                        {linha.valores.categoria || 'Sem categoria'}
                      </td>
                      <td className="px-2 py-2 text-muted-foreground">
                        {equipamento
                          ? STATUS_LABEL[equipamento.status]
                          : linha.valores.status || 'Disponível'}
                      </td>
                      <td className="px-2 py-2 text-muted-foreground">
                        {equipamento ? (equipamento.projeto?.nome ?? '—') : linha.valores.projeto || '—'}
                      </td>
                      <td className="px-2 py-2">
                        {equipamento ? (
                          <span className="inline-flex items-center gap-1 text-[#178A4C]">
                            <CheckCircle2 className="size-3.5" /> OK
                          </span>
                        ) : (
                          <span className="text-xs text-destructive">{linha.erros.join('; ')}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {precisaFotoPadrao ? (
        <div className="flex flex-col gap-1">
          <Label>Foto padrão</Label>
          <p className="text-xs text-muted-foreground">
            A foto de identificação é obrigatória. Ela será usada nos equipamentos sem foto_url no
            CSV, e pode ser trocada depois editando cada equipamento.
          </p>
          <label
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-input bg-muted/40 px-3 py-2.5 text-sm',
              importando && 'pointer-events-none opacity-60'
            )}
          >
            <Camera className="icon-pop size-5 shrink-0 text-muted-foreground" />
            <span className="flex-1 truncate">
              {fotoPadrao
                ? `${fotoPadrao.name} · ${(fotoPadrao.size / 1024).toFixed(0)} KB`
                : 'Clique para adicionar uma foto'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={(event) => setFotoPadrao(event.target.files?.[0] ?? null)}
            />
          </label>
        </div>
      ) : null}

      <DialogFooter className="items-center">
        {importando ? (
          <span className="mr-auto text-sm text-muted-foreground">
            Importando {progresso} de {validas.length}...
          </span>
        ) : null}
        <Button type="button" variant="outline" onClick={onClose} disabled={importando}>
          Cancelar
        </Button>
        <Button type="button" onClick={handleImportar} disabled={!podeImportar}>
          {importando
            ? 'Importando...'
            : `Importar ${validas.length || ''} equipamento${validas.length === 1 ? '' : 's'}`}
        </Button>
      </DialogFooter>

      <NewProjectDialog
        open={novoProjetoNome !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setNovoProjetoNome(null)
        }}
        nomeInicial={novoProjetoNome ?? ''}
        onCreated={(projeto) => {
          if (modo === 'projeto') setProjetoId(projeto.id)
        }}
      />
    </>
  )
}

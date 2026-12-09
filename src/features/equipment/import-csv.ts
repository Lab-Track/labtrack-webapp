import { normalizarTexto, parseCsv } from '@/lib/csv'
import { cadastrarEquipamento, enviarFotoEquipamento } from './api'
import type { Projeto, StatusEquipamento } from './types'

type Coluna = 'nome' | 'laboratorio' | 'quantidade' | 'categoria' | 'status' | 'projeto' | 'foto'

// Nomes de cabeçalho aceitos para cada coluna (comparados sem acento e sem maiúsculas).
const ALIASES: Record<Coluna, string[]> = {
  nome: ['nome', 'equipamento', 'nome do equipamento'],
  laboratorio: ['laboratorio', 'localizacao', 'local'],
  quantidade: ['quantidade', 'qtd', 'qtd total', 'qtdtotal', 'unidades'],
  categoria: ['categoria'],
  status: ['status', 'estado', 'estado inicial'],
  projeto: ['projeto', 'projeto id', 'projetoid'],
  foto: ['foto', 'foto url', 'fotourl', 'url da foto'],
}

const COLUNAS_OBRIGATORIAS: Coluna[] = ['nome', 'laboratorio', 'quantidade']

// Mesmos estados iniciais do cadastro manual.
const STATUS_ACEITOS: Record<string, StatusEquipamento> = {
  disponivel: 'DISPONIVEL',
  manutencao: 'MANUTENCAO',
  'em manutencao': 'MANUTENCAO',
  inativo: 'INATIVO',
}

export const MODELO_CSV: string[][] = [
  ['nome', 'laboratorio', 'quantidade', 'categoria', 'status', 'projeto', 'foto_url'],
  ['Arduino Uno R3', 'Laboratório de Eletrônica', '5', 'Microcontroladores', 'Disponível', 'Robótica Educacional', ''],
  ['Multímetro Digital', 'Laboratório de Eletrônica', '2', 'Medição', 'Manutenção', '', ''],
]

export type ModoImportacao = 'geral' | 'projeto'

export interface EquipamentoImportado {
  nome: string
  laboratorio: string
  quantidade: number
  categoria: string
  status: StatusEquipamento
  projeto: Projeto | null
  fotoUrl: string | null
}

export interface LinhaImportacao {
  // Número da linha no arquivo (1 é o cabeçalho), pra o técnico achar no Excel.
  linha: number
  valores: Partial<Record<Coluna, string>>
  equipamento: EquipamentoImportado | null
  erros: string[]
}

export interface ResultadoLeitura {
  linhas: LinhaImportacao[]
  // Erro que impede ler o arquivo inteiro (ex.: faltou uma coluna obrigatória).
  erroArquivo: string | null
}

function mapearCabecalho(cabecalho: string[]): Partial<Record<Coluna, number>> {
  const indices: Partial<Record<Coluna, number>> = {}
  cabecalho.forEach((titulo, index) => {
    const normalizado = normalizarTexto(titulo).replace(/[_-]+/g, ' ')
    const coluna = (Object.keys(ALIASES) as Coluna[]).find((key) =>
      ALIASES[key].includes(normalizado)
    )
    if (coluna && indices[coluna] === undefined) indices[coluna] = index
  })
  return indices
}

function encontrarProjeto(valor: string, projetos: Projeto[]): Projeto | null {
  const normalizado = normalizarTexto(valor)
  return (
    projetos.find((projeto) => projeto.id === valor.trim()) ??
    projetos.find((projeto) => normalizarTexto(projeto.nome) === normalizado) ??
    null
  )
}

export function lerCsvEquipamentos(
  conteudo: string,
  opcoes: { modo: ModoImportacao; projetoSelecionado: Projeto | null; projetos: Projeto[] }
): ResultadoLeitura {
  const [cabecalho, ...registros] = parseCsv(conteudo)
  if (!cabecalho) {
    return { linhas: [], erroArquivo: 'O arquivo está vazio.' }
  }

  const indices = mapearCabecalho(cabecalho)
  const faltando = COLUNAS_OBRIGATORIAS.filter((coluna) => indices[coluna] === undefined)
  if (faltando.length > 0) {
    return {
      linhas: [],
      erroArquivo: `Coluna(s) obrigatória(s) ausente(s) no cabeçalho: ${faltando.join(', ')}.`,
    }
  }
  if (registros.length === 0) {
    return { linhas: [], erroArquivo: 'O arquivo não tem nenhuma linha de equipamento.' }
  }

  const linhas = registros.map((registro, index): LinhaImportacao => {
    const valores: Partial<Record<Coluna, string>> = {}
    for (const [coluna, posicao] of Object.entries(indices) as [Coluna, number][]) {
      valores[coluna] = (registro[posicao] ?? '').trim()
    }

    const erros: string[] = []
    const nome = valores.nome ?? ''
    const laboratorio = valores.laboratorio ?? ''
    const categoria = valores.categoria ?? ''
    if (!nome) erros.push('Nome vazio')
    if (!laboratorio) erros.push('Localização vazia')
    if (laboratorio.length > 255) erros.push('Localização com mais de 255 caracteres')
    if (categoria.length > 100) erros.push('Categoria com mais de 100 caracteres')

    const quantidade = Number((valores.quantidade ?? '').replace(',', '.'))
    if (!Number.isInteger(quantidade) || quantidade < 1) {
      erros.push('Quantidade deve ser um número inteiro maior que zero')
    }

    let status: StatusEquipamento = 'DISPONIVEL'
    if (valores.status) {
      const encontrado = STATUS_ACEITOS[normalizarTexto(valores.status)]
      if (encontrado) status = encontrado
      else erros.push(`Status "${valores.status}" inválido (use Disponível, Manutenção ou Inativo)`)
    }

    let projeto: Projeto | null = null
    if (opcoes.modo === 'projeto') {
      projeto = opcoes.projetoSelecionado
    } else if (valores.projeto) {
      projeto = encontrarProjeto(valores.projeto, opcoes.projetos)
      if (!projeto) erros.push(`Projeto "${valores.projeto}" não encontrado`)
    }

    return {
      linha: index + 2,
      valores,
      erros,
      equipamento:
        erros.length === 0
          ? {
              nome,
              laboratorio,
              quantidade,
              categoria,
              status,
              projeto,
              fotoUrl: valores.foto || null,
            }
          : null,
    }
  })

  return { linhas, erroArquivo: null }
}

export interface FalhaImportacao {
  linha: number
  nome: string
  mensagem: string
}

export interface ResultadoImportacao {
  importados: number
  falhas: FalhaImportacao[]
}

// Cadastra uma linha por vez (o backend cria as unidades de cada equipamento em transação própria)
// e segue mesmo se uma falhar, pra devolver no fim a lista do que não entrou.
export async function importarEquipamentos(
  linhas: LinhaImportacao[],
  opcoes: { fotoPadrao: File | null; onProgresso?: (concluidos: number) => void }
): Promise<ResultadoImportacao> {
  const validas = linhas.filter(
    (linha): linha is LinhaImportacao & { equipamento: EquipamentoImportado } =>
      linha.equipamento !== null
  )
  const precisaFotoPadrao = validas.some((linha) => !linha.equipamento.fotoUrl)
  if (precisaFotoPadrao && !opcoes.fotoPadrao) {
    throw new Error('Escolha uma foto padrão para os equipamentos sem foto_url.')
  }
  // A foto padrão é enviada uma vez só e a mesma URL vale pra todas as linhas sem foto.
  const fotoPadraoUrl =
    precisaFotoPadrao && opcoes.fotoPadrao
      ? await enviarFotoEquipamento(opcoes.fotoPadrao)
      : null

  const falhas: FalhaImportacao[] = []
  let importados = 0
  for (const [index, { linha, equipamento }] of validas.entries()) {
    try {
      await cadastrarEquipamento({
        nome: equipamento.nome,
        laboratorio: equipamento.laboratorio,
        categoria: equipamento.categoria,
        quantidade: equipamento.quantidade,
        status: equipamento.status,
        projetoId: equipamento.projeto?.id ?? null,
        fotoUrl: equipamento.fotoUrl ?? (fotoPadraoUrl as string),
      })
      importados += 1
    } catch (error) {
      falhas.push({
        linha,
        nome: equipamento.nome,
        mensagem: error instanceof Error ? error.message : 'Erro desconhecido',
      })
    }
    opcoes.onProgresso?.(index + 1)
  }

  return { importados, falhas }
}

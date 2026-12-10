import type {
  Equipamento,
  Projeto,
  StatusEquipamento,
  HistoricoEquipamentoItem,
  UnidadeEquipamento,
} from './types'
import { MOCK_EQUIPAMENTOS, MOCK_HISTORICO_EQUIPAMENTOS, MOCK_PROJETOS } from './mock-data'
import { PROFESSORES_MOCK } from '@/features/loans/mock-data'
import { getToken } from '@/lib/auth'

export const DEFAULT_PAGE_SIZE = 4

const API_URL = import.meta.env.VITE_API_URL
const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false'
const MOCK_DELAY_MS = 300

export interface EquipamentosPage {
  items: Equipamento[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface FetchEquipamentosParams {
  status?: StatusEquipamento
  search?: string
  projetoId?: string
  page?: number
  pageSize?: number
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function buildAuthHeaders(): HeadersInit {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// O Spring Data expõe Page<T> como { content, totalElements, number, size, totalPages, ... }
// (number é 0-based); aqui achatamos para o formato que o resto do app usa, mantendo a
// paginação 1-based já adotada pelo modo mock.
interface SpringPage<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
}

function mapSpringPage<T>(springPage: SpringPage<T>, requestedPage: number): {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
} {
  return {
    items: springPage.content,
    page: requestedPage,
    pageSize: springPage.size,
    total: springPage.totalElements,
    totalPages: springPage.totalPages,
  }
}

// O backend serializa id como número (Long), mas o resto do app (inclusive os <Select> que
// usam o id como value) trata id como string — sem essa conversão, comparações como
// `item.id === equipamentoId` ficam inconsistentes dependendo de onde o valor veio, e o
// Radix Select para de refletir a seleção no texto do trigger.
interface ProjetoApiResponse {
  id: number
  nome: string
  professorId?: number
  professorResponsavel: string | null
}

interface EquipamentoApiResponse extends Omit<Equipamento, 'id' | 'projeto'> {
  id: number
  projeto: ProjetoApiResponse | null
}

function normalizeProjeto(raw: ProjetoApiResponse): Projeto {
  return {
    ...raw,
    id: String(raw.id),
    professorId: raw.professorId === undefined ? undefined : String(raw.professorId),
  }
}

function normalizeEquipamento(raw: EquipamentoApiResponse): Equipamento {
  return {
    ...raw,
    id: String(raw.id),
    projeto: raw.projeto ? normalizeProjeto(raw.projeto) : null,
  }
}

function matchesFilters(
  equipamento: Equipamento,
  params: FetchEquipamentosParams
): boolean {
  if (params.status && equipamento.status !== params.status) return false
  if (params.projetoId && equipamento.projeto?.id !== params.projetoId) {
    return false
  }
  if (params.search) {
    const term = params.search.trim().toLowerCase()
    const matchesNome = equipamento.nome.toLowerCase().includes(term)
    const matchesCodigo = equipamento.codigo.toLowerCase().includes(term)
    if (!matchesNome && !matchesCodigo) return false
  }
  return true
}

async function fetchEquipamentosMock(
  params: FetchEquipamentosParams
): Promise<EquipamentosPage> {
  await delay(MOCK_DELAY_MS)
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE
  const filtered = MOCK_EQUIPAMENTOS.filter((item) =>
    matchesFilters(item, params)
  )
  const start = (page - 1) * pageSize
  const items = filtered.slice(start, start + pageSize)
  const total = filtered.length

  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  }
}

async function fetchProjetosMock(): Promise<Projeto[]> {
  await delay(MOCK_DELAY_MS)
  // Cópia: devolver o próprio array, alterado no cadastro, esconderia a mudança do React Query.
  return [...MOCK_PROJETOS]
}

async function fetchEquipamentoMock(id: string): Promise<Equipamento> {
  await delay(MOCK_DELAY_MS)
  const equipamento = MOCK_EQUIPAMENTOS.find((item) => item.id === id)
  if (!equipamento) throw new Error(`Equipamento não encontrado: ${id}`)
  return equipamento
}

async function fetchHistoricoEquipamentoMock(id: string): Promise<HistoricoEquipamentoItem[]> {
  await delay(MOCK_DELAY_MS)
  return MOCK_HISTORICO_EQUIPAMENTOS[id] ?? []
}

export async function fetchEquipamentos(
  params: FetchEquipamentosParams = {}
): Promise<EquipamentosPage> {
  if (USE_MOCK) return fetchEquipamentosMock(params)

  const page = params.page ?? 1
  const searchParams = new URLSearchParams()
  if (params.status) searchParams.set('status', params.status)
  if (params.search) searchParams.set('search', params.search)
  if (params.projetoId) searchParams.set('projectId', params.projetoId)
  searchParams.set('page', String(page - 1))
  searchParams.set('size', String(params.pageSize ?? DEFAULT_PAGE_SIZE))

  const response = await fetch(
    `${API_URL}/api/equipment?${searchParams.toString()}`,
    { headers: buildAuthHeaders() }
  )
  if (!response.ok) {
    throw new Error(`Falha ao buscar equipamentos: ${response.status}`)
  }
  const springPage: SpringPage<EquipamentoApiResponse> = await response.json()
  return mapSpringPage(
    { ...springPage, content: springPage.content.map(normalizeEquipamento) },
    page
  )
}

export async function fetchEquipamento(id: string): Promise<Equipamento> {
  if (USE_MOCK) return fetchEquipamentoMock(id)

  const response = await fetch(`${API_URL}/api/equipment/${id}`, {
    headers: buildAuthHeaders(),
  })
  if (!response.ok) {
    throw new Error(`Falha ao buscar equipamento ${id}: ${response.status}`)
  }
  const raw: EquipamentoApiResponse = await response.json()
  return normalizeEquipamento(raw)
}

// O backend não usa os mesmos nomes de campo do front para esse DTO (ver
// EquipmentHistoryDTO.java): loanId/eventType/eventDate/studentName/professorName/quantity,
// com eventType valendo "RETIRADA" ou "DEVOLUCAO" em vez de "EMPRESTIMO"/"DEVOLUCAO".
interface EquipmentHistoryResponse {
  loanId: number
  eventType: 'RETIRADA' | 'DEVOLUCAO'
  eventDate: string
  studentName: string
  professorName: string | null
  quantity: number
}

function mapHistoricoItem(item: EquipmentHistoryResponse): HistoricoEquipamentoItem {
  return {
    id: `${item.loanId}-${item.eventType}-${item.eventDate}`,
    tipo: item.eventType === 'RETIRADA' ? 'EMPRESTIMO' : 'DEVOLUCAO',
    data: item.eventDate,
    aluno: item.studentName,
    quantidade: item.quantity,
    professor: item.professorName,
  }
}

export async function fetchHistoricoEquipamento(
  id: string
): Promise<HistoricoEquipamentoItem[]> {
  if (USE_MOCK) return fetchHistoricoEquipamentoMock(id)

  const response = await fetch(
    `${API_URL}/api/equipment/${id}/history`,
    { headers: buildAuthHeaders() }
  )
  if (!response.ok) {
    throw new Error(`Falha ao buscar histórico: ${response.status}`)
  }
  const springPage: SpringPage<EquipmentHistoryResponse> = await response.json()
  return springPage.content.map(mapHistoricoItem)
}

const HISTORICO_COMPLETO_PAGE_SIZE = 100

// Percorre todas as páginas do histórico do equipamento (o endpoint limita size a 100).
export async function fetchHistoricoEquipamentoCompleto(
  id: string
): Promise<HistoricoEquipamentoItem[]> {
  if (USE_MOCK) return fetchHistoricoEquipamentoMock(id)

  const items: HistoricoEquipamentoItem[] = []
  let page = 0
  let totalPages = 1
  while (page < totalPages) {
    const response = await fetch(
      `${API_URL}/api/equipment/${id}/history?page=${page}&size=${HISTORICO_COMPLETO_PAGE_SIZE}`,
      { headers: buildAuthHeaders() }
    )
    if (!response.ok) {
      throw new Error(`Falha ao buscar histórico: ${response.status}`)
    }
    const springPage: SpringPage<EquipmentHistoryResponse> = await response.json()
    items.push(...springPage.content.map(mapHistoricoItem))
    totalPages = springPage.totalPages
    page += 1
  }
  return items
}

export async function fetchProjetos(): Promise<Projeto[]> {
  if (USE_MOCK) return fetchProjetosMock()

  const response = await fetch(`${API_URL}/api/projects`, {
    headers: buildAuthHeaders(),
  })
  if (!response.ok) {
    throw new Error(`Falha ao buscar projetos: ${response.status}`)
  }
  const projetos: ProjetoApiResponse[] = await response.json()
  return projetos.map(normalizeProjeto)
}

export interface CadastrarProjetoInput {
  nome: string
  professorId: string
}

const ERRO_PROJETO_DUPLICADO = 'Já existe um projeto com esse nome.'
const ERRO_PROFESSOR_NAO_ENCONTRADO = 'Professor não encontrado.'

async function cadastrarProjetoMock(input: CadastrarProjetoInput): Promise<Projeto> {
  await delay(MOCK_DELAY_MS)
  const nome = input.nome.trim()
  if (MOCK_PROJETOS.some((item) => item.nome.toLowerCase() === nome.toLowerCase())) {
    throw new Error(ERRO_PROJETO_DUPLICADO)
  }
  const professor = PROFESSORES_MOCK.find((item) => item.id === input.professorId)
  if (!professor) throw new Error(ERRO_PROFESSOR_NAO_ENCONTRADO)
  const projeto: Projeto = {
    id: `proj-${MOCK_PROJETOS.length + 1}`,
    nome,
    professorId: professor.id,
    professorResponsavel: professor.nome,
  }
  MOCK_PROJETOS.push(projeto)
  return projeto
}

export async function cadastrarProjeto(input: CadastrarProjetoInput): Promise<Projeto> {
  if (USE_MOCK) return cadastrarProjetoMock(input)

  const response = await fetch(`${API_URL}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...buildAuthHeaders() },
    body: JSON.stringify({ nome: input.nome, professorId: Number(input.professorId) }),
  })
  if (response.status === 409) throw new Error(ERRO_PROJETO_DUPLICADO)
  if (response.status === 404) throw new Error(ERRO_PROFESSOR_NAO_ENCONTRADO)
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao cadastrar o projeto'))
  }
  const raw: ProjetoApiResponse = await response.json()
  return normalizeProjeto(raw)
}

async function excluirEquipamentoMock(id: string): Promise<void> {
  await delay(MOCK_DELAY_MS)
  const index = MOCK_EQUIPAMENTOS.findIndex((item) => item.id === id)
  if (index === -1) throw new Error(`Equipamento não encontrado: ${id}`)
  MOCK_EQUIPAMENTOS.splice(index, 1)
}

export async function excluirEquipamento(id: string): Promise<void> {
  if (USE_MOCK) return excluirEquipamentoMock(id)

  const response = await fetch(`${API_URL}/api/equipment/${id}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(),
  })
  if (!response.ok) {
    throw new Error(`Falha ao excluir equipamento ${id}: ${response.status}`)
  }
}

export interface CadastrarEquipamentoInput {
  nome: string
  laboratorio: string
  categoria: string
  quantidade: number
  status: StatusEquipamento
  foto: File
}

export interface AtualizarEquipamentoInput {
  nome: string
  laboratorio: string
  categoria: string
  quantidade: number
  projetoId: string | null
  // Mantém a foto atual quando o técnico não escolhe uma nova (o backend exige fotoUrl sempre).
  foto: File | null
  fotoAtualUrl: string | null
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json()
    return body.message ?? fallback
  } catch {
    return fallback
  }
}

async function uploadFotoEquipamento(foto: File): Promise<string> {
  const formData = new FormData()
  formData.append('foto', foto)

  const response = await fetch(`${API_URL}/api/equipment/photos`, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: formData,
  })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao enviar a foto do equipamento'))
  }
  const body: { fotoUrl: string } = await response.json()
  return body.fotoUrl
}

// Cadastro com a foto já enviada (fotoUrl) — usado pelo formulário e pela importação por CSV.
export interface NovoEquipamentoInput {
  nome: string
  laboratorio: string
  categoria: string
  quantidade: number
  status: StatusEquipamento
  projetoId: string | null
  fotoUrl: string
}

export async function enviarFotoEquipamento(foto: File): Promise<string> {
  if (USE_MOCK) {
    await delay(MOCK_DELAY_MS)
    return `mock/equipamentos/${foto.name}`
  }
  return uploadFotoEquipamento(foto)
}

async function cadastrarEquipamentoMock(input: NovoEquipamentoInput): Promise<Equipamento> {
  await delay(MOCK_DELAY_MS)
  const projeto = input.projetoId
    ? MOCK_PROJETOS.find((item) => item.id === input.projetoId) ?? null
    : null
  if (input.projetoId && !projeto) {
    throw new Error(`Projeto não encontrado: ${input.projetoId}`)
  }
  const novoId = String(Math.max(0, ...MOCK_EQUIPAMENTOS.map((item) => Number(item.id))) + 1)
  const equipamento: Equipamento = {
    id: novoId,
    nome: input.nome,
    codigo: `EQ-${novoId.padStart(3, '0')}`,
    fotoUrl: null,
    status: input.status,
    categoria: input.categoria || 'Sem categoria',
    laboratorio: input.laboratorio,
    bancada: null,
    qtdDisponivel: input.status === 'DISPONIVEL' ? input.quantidade : 0,
    qtdTotal: input.quantidade,
    projeto,
    cadastradoEm: new Date().toISOString(),
  }
  MOCK_EQUIPAMENTOS.unshift(equipamento)
  return equipamento
}

export async function cadastrarEquipamento(input: NovoEquipamentoInput): Promise<Equipamento> {
  if (USE_MOCK) return cadastrarEquipamentoMock(input)

  const response = await fetch(`${API_URL}/api/equipment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...buildAuthHeaders() },
    body: JSON.stringify({
      nome: input.nome,
      fotoUrl: input.fotoUrl,
      status: input.status,
      categoria: input.categoria || undefined,
      laboratorio: input.laboratorio,
      qtdTotal: input.quantidade,
      projetoId: input.projetoId ? Number(input.projetoId) : undefined,
    }),
  })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao cadastrar o equipamento'))
  }
  const raw: EquipamentoApiResponse = await response.json()
  return normalizeEquipamento(raw)
}

export async function criarEquipamento(
  input: CadastrarEquipamentoInput
): Promise<Equipamento> {
  const fotoUrl = await enviarFotoEquipamento(input.foto)
  return cadastrarEquipamento({
    nome: input.nome,
    laboratorio: input.laboratorio,
    categoria: input.categoria,
    quantidade: input.quantidade,
    status: input.status,
    projetoId: null,
    fotoUrl,
  })
}

async function atualizarEquipamentoMock(
  id: string,
  input: AtualizarEquipamentoInput
): Promise<Equipamento> {
  await delay(MOCK_DELAY_MS)
  const index = MOCK_EQUIPAMENTOS.findIndex((item) => item.id === id)
  if (index === -1) throw new Error(`Equipamento não encontrado: ${id}`)
  const projeto = input.projetoId
    ? MOCK_PROJETOS.find((item) => item.id === input.projetoId) ?? null
    : null
  const equipamento: Equipamento = {
    ...MOCK_EQUIPAMENTOS[index],
    nome: input.nome,
    laboratorio: input.laboratorio,
    categoria: input.categoria || 'Sem categoria',
    qtdTotal: input.quantidade,
    projeto,
  }
  MOCK_EQUIPAMENTOS[index] = equipamento
  return equipamento
}

export async function atualizarEquipamento(
  id: string,
  input: AtualizarEquipamentoInput
): Promise<Equipamento> {
  if (USE_MOCK) return atualizarEquipamentoMock(id, input)

  const fotoUrl = input.foto ? await uploadFotoEquipamento(input.foto) : input.fotoAtualUrl
  if (!fotoUrl) {
    throw new Error('A foto de identificação é obrigatória.')
  }

  const response = await fetch(`${API_URL}/api/equipment/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...buildAuthHeaders() },
    body: JSON.stringify({
      nome: input.nome,
      fotoUrl,
      categoria: input.categoria || undefined,
      laboratorio: input.laboratorio,
      qtdTotal: input.quantidade,
      projetoId: input.projetoId ? Number(input.projetoId) : undefined,
    }),
  })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao atualizar o equipamento'))
  }
  const raw: EquipamentoApiResponse = await response.json()
  return normalizeEquipamento(raw)
}

// Status (DISPONIVEL/MANUTENCAO/DANIFICADO/INATIVO/EMPRESTADO) passou a valer por unidade, não
// pro equipamento inteiro — evita que 1 de N unidades idênticas com problema torne as outras
// indisponíveis também. equipamento.status (acima) continua um agregado só de leitura.
const MOCK_UNIDADES: Record<string, UnidadeEquipamento[]> = {}

function montarUnidadesMock(equipamento: Equipamento): UnidadeEquipamento[] {
  const emprestadas = equipamento.qtdTotal - equipamento.qtdDisponivel
  const statusDasLivres: StatusEquipamento =
    equipamento.status === 'DISPONIVEL' || equipamento.status === 'EMPRESTADO'
      ? 'DISPONIVEL'
      : equipamento.status
  return Array.from({ length: equipamento.qtdTotal }, (_, index) => ({
    id: `${equipamento.id}-unidade-${index + 1}`,
    unitNumber: index + 1,
    status: index < emprestadas ? 'EMPRESTADO' : statusDasLivres,
  }))
}

function unidadesMockDoEquipamento(equipamento: Equipamento): UnidadeEquipamento[] {
  if (!MOCK_UNIDADES[equipamento.id]) {
    MOCK_UNIDADES[equipamento.id] = montarUnidadesMock(equipamento)
  }
  return MOCK_UNIDADES[equipamento.id]
}

function agregarStatusMock(unidades: UnidadeEquipamento[]): StatusEquipamento {
  const prioridade: StatusEquipamento[] = ['DISPONIVEL', 'EMPRESTADO', 'MANUTENCAO', 'DANIFICADO']
  return prioridade.find((status) => unidades.some((u) => u.status === status)) ?? 'INATIVO'
}

async function fetchUnidadesEquipamentoMock(equipamentoId: string): Promise<UnidadeEquipamento[]> {
  await delay(MOCK_DELAY_MS)
  const equipamento = MOCK_EQUIPAMENTOS.find((item) => item.id === equipamentoId)
  if (!equipamento) throw new Error(`Equipamento não encontrado: ${equipamentoId}`)
  return unidadesMockDoEquipamento(equipamento)
}

async function atualizarStatusUnidadeMock(
  equipamentoId: string,
  unidadeId: string,
  status: StatusEquipamento
): Promise<UnidadeEquipamento> {
  await delay(MOCK_DELAY_MS)
  const equipamento = MOCK_EQUIPAMENTOS.find((item) => item.id === equipamentoId)
  if (!equipamento) throw new Error(`Equipamento não encontrado: ${equipamentoId}`)
  const unidades = unidadesMockDoEquipamento(equipamento)
  const unidade = unidades.find((item) => item.id === unidadeId)
  if (!unidade) throw new Error(`Unidade não encontrada: ${unidadeId}`)

  unidade.status = status
  equipamento.status = agregarStatusMock(unidades)
  equipamento.qtdDisponivel = unidades.filter((item) => item.status === 'DISPONIVEL').length
  return unidade
}

export async function fetchUnidadesEquipamento(equipamentoId: string): Promise<UnidadeEquipamento[]> {
  if (USE_MOCK) return fetchUnidadesEquipamentoMock(equipamentoId)

  const response = await fetch(`${API_URL}/api/equipment/${equipamentoId}/units`, {
    headers: buildAuthHeaders(),
  })
  if (!response.ok) {
    throw new Error(`Falha ao buscar unidades do equipamento: ${response.status}`)
  }
  const raw: { id: number; unitNumber: number; status: StatusEquipamento }[] = await response.json()
  return raw.map((item) => ({ id: String(item.id), unitNumber: item.unitNumber, status: item.status }))
}

export async function atualizarStatusUnidade(
  equipamentoId: string,
  unidadeId: string,
  status: StatusEquipamento,
  motivo?: string
): Promise<UnidadeEquipamento> {
  if (USE_MOCK) return atualizarStatusUnidadeMock(equipamentoId, unidadeId, status)

  const response = await fetch(`${API_URL}/api/equipment/${equipamentoId}/units/${unidadeId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...buildAuthHeaders() },
    body: JSON.stringify({ status, motivo: motivo || undefined }),
  })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao atualizar o status da unidade'))
  }
  const raw: { id: number; unitNumber: number; status: StatusEquipamento } = await response.json()
  return { id: String(raw.id), unitNumber: raw.unitNumber, status: raw.status }
}

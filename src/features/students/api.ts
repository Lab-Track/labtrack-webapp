import { getToken } from '@/lib/auth'
import { MOCK_ALUNOS, MOCK_EMPRESTIMOS } from '@/features/loans/mock-data'
import { MOCK_ALUNOS_LISTA } from './mock-data'
import type {
  AlunoDetalhe,
  AlunoLista,
  EquipamentoEmprestadoAluno,
  EventoHistoricoAluno,
} from './types'

const API_URL = import.meta.env.VITE_API_URL
const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false'
const MOCK_DELAY_MS = 300

export class AlunoNaoEncontradoError extends Error {
  constructor() {
    super('Aluno não encontrado.')
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function buildAuthHeaders(): HeadersInit {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json()
    return body.message ?? fallback
  } catch {
    return fallback
  }
}

interface ActiveLoanItemResponse {
  loanItemId: number
  equipmentId: number
  equipmentName: string
  itemStatus: string
}

interface ActiveLoanResponse {
  loanId: number
  checkoutDate: string
  expectedReturnDate: string
  extendedDate: string | null
  loanStatus: string
  items: ActiveLoanItemResponse[]
}

// Um empréstimo parcial (loanStatus 'partial') ainda traz os itens já devolvidos; só os
// itens 'loaned' estão, de fato, com o aluno agora.
function mapEmprestimosAtivos(loans: ActiveLoanResponse[]): EquipamentoEmprestadoAluno[] {
  return loans.flatMap((loan) => {
    const porEquipamento = new Map<number, EquipamentoEmprestadoAluno>()
    for (const item of loan.items.filter((i) => i.itemStatus === 'loaned')) {
      const existente = porEquipamento.get(item.equipmentId)
      if (existente) {
        existente.quantidade += 1
        continue
      }
      porEquipamento.set(item.equipmentId, {
        id: `${loan.loanId}-${item.equipmentId}`,
        equipamentoId: String(item.equipmentId),
        equipamentoNome: item.equipmentName,
        quantidade: 1,
        dataRetirada: loan.checkoutDate,
        // O backend considera o prazo prorrogado, quando houver, no cálculo de atraso.
        previsaoDevolucao: loan.extendedDate ?? loan.expectedReturnDate,
        status: loan.loanStatus === 'late' ? 'ATRASADO' : 'EMPRESTADO',
      })
    }
    return [...porEquipamento.values()]
  })
}

async function fetchEmprestimosAtivosMock(
  matricula: string
): Promise<EquipamentoEmprestadoAluno[]> {
  await delay(MOCK_DELAY_MS)
  if (!MOCK_ALUNOS[matricula]) throw new AlunoNaoEncontradoError()
  return MOCK_EMPRESTIMOS.filter((emprestimo) => emprestimo.aluno.matricula === matricula).map(
    (emprestimo) => ({
      id: emprestimo.id,
      equipamentoId: emprestimo.equipamentoId,
      equipamentoNome: emprestimo.equipamentoNome,
      quantidade: emprestimo.quantidade,
      dataRetirada: emprestimo.dataSaida,
      previsaoDevolucao: emprestimo.previsaoDevolucao,
      status: emprestimo.status,
    })
  )
}

export async function fetchEmprestimosAtivosDoAluno(
  matricula: string
): Promise<EquipamentoEmprestadoAluno[]> {
  if (USE_MOCK) return fetchEmprestimosAtivosMock(matricula)

  const response = await fetch(
    `${API_URL}/api/students/${encodeURIComponent(matricula)}/active-loans`,
    { headers: buildAuthHeaders() }
  )
  if (response.status === 404) throw new AlunoNaoEncontradoError()
  if (!response.ok) {
    throw new Error(`Falha ao buscar empréstimos do aluno: ${response.status}`)
  }
  const loans: ActiveLoanResponse[] = await response.json()
  return mapEmprestimosAtivos(loans)
}

export const DEFAULT_ALUNOS_PAGE_SIZE = 10

export interface AlunosPage {
  items: AlunoLista[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface FetchAlunosParams {
  search?: string
  page?: number
  pageSize?: number
}

interface StudentSummaryApiResponse {
  id: number
  name: string
  registrationNumber: string
  email: string
  phone: string | null
  reliabilityRate: number
  professorName: string | null
  overdue: boolean
}

function normalizeAluno(raw: StudentSummaryApiResponse): AlunoLista {
  return {
    id: String(raw.id),
    nome: raw.name,
    matricula: raw.registrationNumber,
    email: raw.email,
    telefone: raw.phone ?? '',
    confiabilidade: Number(raw.reliabilityRate),
    professor: raw.professorName,
    emAtraso: raw.overdue,
  }
}

function matchesAlunoSearch(aluno: AlunoLista, search?: string): boolean {
  if (!search) return true
  const term = search.trim().toLowerCase()
  return (
    aluno.nome.toLowerCase().includes(term) || aluno.matricula.toLowerCase().includes(term)
  )
}

async function fetchAlunosMock(params: FetchAlunosParams): Promise<AlunosPage> {
  await delay(MOCK_DELAY_MS)
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? DEFAULT_ALUNOS_PAGE_SIZE
  const filtrados = MOCK_ALUNOS_LISTA.filter((aluno) => matchesAlunoSearch(aluno, params.search))
  const start = (page - 1) * pageSize
  const items = filtrados.slice(start, start + pageSize)
  const total = filtrados.length

  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  }
}

export async function fetchAlunos(params: FetchAlunosParams = {}): Promise<AlunosPage> {
  if (USE_MOCK) return fetchAlunosMock(params)

  const page = params.page ?? 1
  const searchParams = new URLSearchParams()
  if (params.search) searchParams.set('search', params.search)
  searchParams.set('page', String(page - 1))
  searchParams.set('size', String(params.pageSize ?? DEFAULT_ALUNOS_PAGE_SIZE))

  const response = await fetch(`${API_URL}/api/students?${searchParams.toString()}`, {
    headers: buildAuthHeaders(),
  })
  if (!response.ok) {
    throw new Error(`Falha ao buscar alunos: ${response.status}`)
  }
  const springPage: {
    content: StudentSummaryApiResponse[]
    totalElements: number
    totalPages: number
    size: number
  } = await response.json()

  return {
    items: springPage.content.map(normalizeAluno),
    page,
    pageSize: springPage.size,
    total: springPage.totalElements,
    totalPages: springPage.totalPages,
  }
}

export interface CadastrarAlunoInput {
  nome: string
  matricula: string
  email: string
  telefone?: string
}

async function criarAlunoMock(input: CadastrarAlunoInput): Promise<AlunoLista> {
  await delay(MOCK_DELAY_MS)
  const novoId = String(Math.max(0, ...MOCK_ALUNOS_LISTA.map((item) => Number(item.id))) + 1)
  const aluno: AlunoLista = {
    id: novoId,
    nome: input.nome,
    matricula: input.matricula,
    email: input.email,
    telefone: input.telefone ?? '',
    confiabilidade: 100,
    professor: null,
    emAtraso: false,
  }
  MOCK_ALUNOS_LISTA.unshift(aluno)
  return aluno
}

export async function criarAluno(input: CadastrarAlunoInput): Promise<AlunoLista> {
  if (USE_MOCK) return criarAlunoMock(input)

  const response = await fetch(`${API_URL}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...buildAuthHeaders() },
    body: JSON.stringify({
      name: input.nome,
      registrationNumber: input.matricula,
      email: input.email,
      phone: input.telefone || undefined,
    }),
  })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao cadastrar aluno'))
  }
  const raw: { id: number; name: string; registrationNumber: string; email: string; phone: string | null; reliabilityRate: number } =
    await response.json()

  return {
    id: String(raw.id),
    nome: raw.name,
    matricula: raw.registrationNumber,
    email: raw.email,
    telefone: raw.phone ?? '',
    confiabilidade: Number(raw.reliabilityRate),
    professor: null,
    emAtraso: false,
  }
}

async function fetchAlunoDetalheMock(matricula: string): Promise<AlunoDetalhe> {
  await delay(MOCK_DELAY_MS)
  const aluno = MOCK_ALUNOS_LISTA.find((item) => item.matricula === matricula)
  if (!aluno) throw new AlunoNaoEncontradoError()
  return {
    id: aluno.id,
    nome: aluno.nome,
    matricula: aluno.matricula,
    email: aluno.email,
    telefone: aluno.telefone,
    confiabilidade: aluno.confiabilidade,
  }
}

export async function fetchAlunoDetalhe(matricula: string): Promise<AlunoDetalhe> {
  if (USE_MOCK) return fetchAlunoDetalheMock(matricula)

  const response = await fetch(`${API_URL}/api/students/${encodeURIComponent(matricula)}`, {
    headers: buildAuthHeaders(),
  })
  if (response.status === 404) throw new AlunoNaoEncontradoError()
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao buscar aluno'))
  }
  const raw: {
    id: number
    name: string
    registrationNumber: string
    email: string
    phone: string | null
    reliabilityRate: number
  } = await response.json()

  return {
    id: String(raw.id),
    nome: raw.name,
    matricula: raw.registrationNumber,
    email: raw.email,
    telefone: raw.phone ?? '',
    confiabilidade: Number(raw.reliabilityRate),
  }
}

export const DEFAULT_HISTORICO_PAGE_SIZE = 10

export interface HistoricoAlunoPage {
  items: EventoHistoricoAluno[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

interface StudentLoanHistoryApiResponse {
  loanId: number
  eventType: 'RETIRADA' | 'DEVOLUCAO'
  eventDate: string
  equipmentId: number
  equipmentName: string
  professorName: string
  quantity: number
  returnCondition: string | null
}

// Modo mock não grava devoluções de verdade (ver registrarDevolucao), então só dá pra
// reconstruir os eventos de retirada a partir de MOCK_EMPRESTIMOS.
async function fetchHistoricoAlunoMock(matricula: string): Promise<HistoricoAlunoPage> {
  await delay(MOCK_DELAY_MS)
  if (!MOCK_ALUNOS_LISTA.some((item) => item.matricula === matricula)) {
    throw new AlunoNaoEncontradoError()
  }
  const items: EventoHistoricoAluno[] = MOCK_EMPRESTIMOS.filter(
    (emprestimo) => emprestimo.aluno.matricula === matricula
  ).map((emprestimo) => ({
    id: `retirada-${emprestimo.id}`,
    tipo: 'RETIRADA',
    data: emprestimo.dataSaida,
    equipamentoId: emprestimo.equipamentoId,
    equipamentoNome: emprestimo.equipamentoNome,
    professor: emprestimo.professor,
    quantidade: emprestimo.quantidade,
    condicaoDevolucao: null,
  }))

  return { items, page: 1, pageSize: Math.max(items.length, 1), total: items.length, totalPages: 1 }
}

export async function fetchHistoricoAluno(
  matricula: string,
  params: { page?: number; pageSize?: number } = {}
): Promise<HistoricoAlunoPage> {
  if (USE_MOCK) return fetchHistoricoAlunoMock(matricula)

  const page = params.page ?? 1
  const searchParams = new URLSearchParams()
  searchParams.set('page', String(page - 1))
  searchParams.set('size', String(params.pageSize ?? DEFAULT_HISTORICO_PAGE_SIZE))

  const response = await fetch(
    `${API_URL}/api/students/${encodeURIComponent(matricula)}/loans?${searchParams.toString()}`,
    { headers: buildAuthHeaders() }
  )
  if (response.status === 404) throw new AlunoNaoEncontradoError()
  if (!response.ok) {
    throw new Error(`Falha ao buscar histórico do aluno: ${response.status}`)
  }
  const springPage: {
    content: StudentLoanHistoryApiResponse[]
    totalElements: number
    totalPages: number
    size: number
  } = await response.json()

  return {
    items: springPage.content.map((raw) => ({
      id: `${raw.eventType.toLowerCase()}-${raw.loanId}-${raw.eventDate}`,
      tipo: raw.eventType,
      data: raw.eventDate,
      equipamentoId: String(raw.equipmentId),
      equipamentoNome: raw.equipmentName,
      professor: raw.professorName,
      quantidade: raw.quantity,
      condicaoDevolucao: raw.returnCondition,
    })),
    page,
    pageSize: springPage.size,
    total: springPage.totalElements,
    totalPages: springPage.totalPages,
  }
}

async function excluirAlunoMock(id: string): Promise<void> {
  await delay(MOCK_DELAY_MS)
  const index = MOCK_ALUNOS_LISTA.findIndex((item) => item.id === id)
  if (index === -1) throw new AlunoNaoEncontradoError()
  MOCK_ALUNOS_LISTA.splice(index, 1)
}

export async function excluirAluno(id: string): Promise<void> {
  if (USE_MOCK) return excluirAlunoMock(id)

  const response = await fetch(`${API_URL}/api/students/${id}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(),
  })
  if (response.status === 404) throw new AlunoNaoEncontradoError()
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Falha ao excluir aluno'))
  }
}

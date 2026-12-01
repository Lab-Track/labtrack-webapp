import { getToken } from '@/lib/auth'
import { MOCK_ALUNOS, MOCK_EMPRESTIMOS } from '@/features/loans/mock-data'
import { MOCK_ALUNOS_LISTA } from './mock-data'
import type { AlunoLista, EquipamentoEmprestadoAluno } from './types'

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

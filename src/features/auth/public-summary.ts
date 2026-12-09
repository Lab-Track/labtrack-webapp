import { useQuery } from '@tanstack/react-query'
import { MOCK_EQUIPAMENTOS } from '@/features/equipment/mock-data'
import { MOCK_EMPRESTIMOS } from '@/features/loans/mock-data'

const API_URL = import.meta.env.VITE_API_URL
const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false'

// Contagens mostradas no painel da tela de login (GET /api/public/summary, sem token).
export interface ResumoPublico {
  totalEquipamentos: number
  emprestadosAgora: number
  pendencias: number
}

async function fetchResumoPublico(): Promise<ResumoPublico> {
  if (USE_MOCK) {
    const ativos = MOCK_EMPRESTIMOS.filter((item) => item.status !== 'DEVOLVIDO')
    return {
      totalEquipamentos: MOCK_EQUIPAMENTOS.length,
      emprestadosAgora: ativos.length,
      pendencias: ativos.filter((item) => item.status === 'ATRASADO').length,
    }
  }

  const response = await fetch(`${API_URL}/api/public/summary`)
  if (!response.ok) {
    throw new Error(`Falha ao buscar o resumo do laboratório: ${response.status}`)
  }
  const body: { totalEquipment: number; activeLoans: number; overdueLoans: number } =
    await response.json()
  return {
    totalEquipamentos: body.totalEquipment,
    emprestadosAgora: body.activeLoans,
    pendencias: body.overdueLoans,
  }
}

export function useResumoPublico() {
  return useQuery({
    queryKey: ['resumo-publico'],
    queryFn: fetchResumoPublico,
    // Tela de login: se a API estiver fora, não fica tentando de novo nem mostra erro.
    retry: false,
    staleTime: 60_000,
  })
}

const TOKEN_KEY = 'labtrack:token'
const USER_KEY = 'labtrack:user'

export interface UsuarioLogado {
  login: string
  nome: string
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function isAuthenticated(): boolean {
  return getToken() !== null
}

// A API não devolve o nome do técnico no login, só o token (cujo subject é o login). Enquanto
// isso, o nome exibido sai do próprio login: "maria.souza@ifma.edu.br" → "Maria Souza".
export function nomeAPartirDoLogin(login: string): string {
  const base = login.split('@')[0] ?? ''
  const palavras = base.split(/[._\-\s]+/).filter(Boolean)
  if (palavras.length === 0) return login
  return palavras
    .map((palavra) => palavra.charAt(0).toLocaleUpperCase('pt-BR') + palavra.slice(1))
    .join(' ')
}

export function setUsuario(usuario: UsuarioLogado): void {
  localStorage.setItem(USER_KEY, JSON.stringify(usuario))
}

export function getUsuario(): UsuarioLogado {
  try {
    const salvo = localStorage.getItem(USER_KEY)
    if (salvo) {
      const usuario = JSON.parse(salvo) as UsuarioLogado
      if (usuario.nome) return usuario
    }
  } catch {
    // valor corrompido: cai no padrão abaixo
  }
  return { login: '', nome: 'Técnico' }
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  const letras = partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : (partes[0] ?? '?').slice(0, 2)
  return letras.toLocaleUpperCase('pt-BR')
}

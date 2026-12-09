// Parser de CSV simples (RFC 4180): aspas duplas, aspas escapadas ("") e quebras de linha
// dentro de campos entre aspas. O separador é detectado pela primeira linha (";" é o padrão do
// Excel em pt-BR, "," o do Google Sheets).

function detectarSeparador(texto: string): ';' | ',' {
  const primeiraLinha = texto.split(/\r?\n/, 1)[0] ?? ''
  const pontoEVirgula = primeiraLinha.split(';').length
  const virgula = primeiraLinha.split(',').length
  return pontoEVirgula >= virgula ? ';' : ','
}

export function parseCsv(conteudo: string): string[][] {
  const texto = conteudo.replace(/^\uFEFF/, '')
  const separador = detectarSeparador(texto)
  const linhas: string[][] = []
  let linha: string[] = []
  let campo = ''
  let entreAspas = false

  for (let i = 0; i < texto.length; i += 1) {
    const char = texto[i]
    if (entreAspas) {
      if (char === '"') {
        if (texto[i + 1] === '"') {
          campo += '"'
          i += 1
        } else {
          entreAspas = false
        }
      } else {
        campo += char
      }
      continue
    }

    if (char === '"') {
      entreAspas = true
    } else if (char === separador) {
      linha.push(campo)
      campo = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && texto[i + 1] === '\n') i += 1
      linha.push(campo)
      linhas.push(linha)
      linha = []
      campo = ''
    } else {
      campo += char
    }
  }

  if (campo !== '' || linha.length > 0) {
    linha.push(campo)
    linhas.push(linha)
  }

  // Ignora linhas totalmente vazias (ex.: linhas em branco no fim do arquivo).
  return linhas.filter((cells) => cells.some((cell) => cell.trim() !== ''))
}

function csvCell(value: string | number): string {
  const text = String(value)
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// Gera CSV com ";" e BOM para o Excel em pt-BR abrir colunas e acentos certos.
export function toCsv(rows: (string | number)[][]): string {
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(';')).join('\n')
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

// Normaliza texto para comparação: minúsculas, sem acento e sem espaços nas pontas.
export function normalizarTexto(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
}

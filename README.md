# LabTrack — Frontend Web

Aplicação web do **LabTrack**, sistema de rastreio de empréstimos de materiais em laboratório, desenvolvido como projeto da disciplina **Projeto e Requisitos de Software** (IFMA).

## Stack

- [React](https://react.dev) + [TypeScript](https://www.typescriptlang.org/docs/)
- [Vite](https://vite.dev) — build tool e servidor de desenvolvimento
- [TanStack Router](https://tanstack.com/router/latest) — roteamento com file-based routing
- [TanStack Query](https://tanstack.com/query/latest) — gerenciamento de estado de servidor
- [Tailwind CSS](https://tailwindcss.com/docs) — estilização utility-first
- [shadcn/ui](https://ui.shadcn.com) (Radix UI, preset Nova) — componentes de UI
- ESLint — padronização e qualidade de código

## Pré-requisitos

- [Node.js](https://nodejs.org) (versão 18 ou superior recomendada)
- npm (instalado junto com o Node.js)
- Git

## Como clonar o repositório

Via SSH (recomendado, requer chave SSH configurada na sua conta do GitHub e acesso à organização LabTrack):

```bash
git clone git@github.com:LabTrack/labtrack-webapp.git
cd labtrack-webapp
```

## Instalação

Instale as dependências do projeto:

```bash
npm install
```

## Configuração do ambiente

Copie o arquivo de exemplo e ajuste se necessário:

```bash
cp .env.example .env
```

Variáveis:

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL base da [API do LabTrack](https://github.com/LabTrack/labtrack-api). Padrão `http://localhost:8080`, funciona se a API estiver rodando localmente (veja o README daquele repositório). |
| `VITE_USE_MOCK_API` | Se `false`, as chamadas vão para a API real; se `true` (ou se a variável/arquivo `.env` não existir), o app usa dados fake embutidos, sem precisar da API no ar. |

**Sem o arquivo `.env`, o app sobe em modo mock por padrão** — útil pra UI isolada, mas os dados não são reais. Para testar com a API, use o técnico de seed (`tecnico.teste` / `Senha@123`, criado pela migration do backend).

## Rodando o projeto

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

O projeto estará disponível em `http://localhost:5173` (ou outra porta, caso a 5173 esteja em uso — o terminal indicará o endereço correto).

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o servidor de desenvolvimento com hot reload |
| `npm run build` | Gera a build de produção |
| `npm run preview` | Serve localmente a build de produção gerada |
| `npm run lint` | Executa o ESLint para checar problemas no código |

## Deploy

O deploy do front é feito na [Vercel](https://vercel.com), importando este repositório diretamente.

### Variáveis de ambiente

Configure em **Project Settings → Environment Variables**, para os ambientes **Production** e **Preview**:

| Variável | Valor |
|---|---|
| `VITE_API_URL` | URL da API em cada ambiente (ex. `https://labtrack-api-dev.fabitz.com.br` para dev) |
| `VITE_USE_MOCK_API` | `false` — essencial para não cair em mock (veja a seção [Configuração do ambiente](#configuração-do-ambiente): sem essa variável, ou com qualquer valor diferente de `false`, o app usa dados fake) |

**Atenção:** essas variáveis são do Vite (prefixo `VITE_`), então são embutidas no bundle **durante o build**, não lidas em runtime. Qualquer alteração nelas exige um **novo deploy/rebuild** na Vercel para ter efeito — só trocar a variável no painel e não disparar um redeploy não muda nada no site já publicado.

### vercel.json

O arquivo [`vercel.json`](./vercel.json) na raiz configura o rewrite de SPA, necessário porque o roteamento é feito no client (TanStack Router): qualquer rota (`/alunos`, `/equipamentos/123` etc.) precisa cair no `index.html` para o React Router assumir, senão a Vercel retorna 404 ao acessar a rota diretamente ou recarregar a página.

### CORS na API

A API (deploy via Coolify) bloqueia por CORS por padrão. É preciso adicionar a URL do front publicado na Vercel (ex. `https://labtrack-webapp.vercel.app`, e o domínio de cada Preview, se aplicável) na variável `CORS_ALLOWED_ORIGINS` configurada no Coolify — sem isso, as chamadas da UI para a API são bloqueadas pelo navegador mesmo com a API no ar.

## Adicionando componentes do shadcn/ui

Para adicionar novos componentes prontos do shadcn/ui ao projeto:

```bash
npx shadcn@latest add <nome-do-componente>
```

Exemplo:

```bash
npx shadcn@latest add dialog
```

Os componentes são adicionados diretamente em `src/components/ui/`, com código totalmente editável.

## Estrutura de rotas

O roteamento é feito via **file-based routing** do TanStack Router. Cada arquivo dentro de `src/routes/` representa uma rota da aplicação:

- `src/routes/__root.tsx` — layout raiz da aplicação
- `src/routes/index.tsx` — rota inicial (`/`)

O arquivo `src/routeTree.gen.ts` é gerado **automaticamente** pelo plugin do TanStack Router a partir dos arquivos em `src/routes/` — não deve ser editado manualmente.

## Path alias

O projeto usa o alias `@/` apontando para a pasta `src/`. Exemplo de uso:

```ts
import { Button } from "@/components/ui/button"
```

## Documentação da stack

Para uma visão mais aprofundada sobre cada tecnologia utilizada e as decisões tomadas, consulte a página de pesquisa de desenvolvimento no Notion do time.
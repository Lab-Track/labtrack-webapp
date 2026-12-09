import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeftRight,
  Bell,
  Cpu,
  History,
  LayoutDashboard,
  LogOut,
  PanelLeftOpen,
  Search,
  Users,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import { cn } from '@/lib/utils'
import { clearToken } from '@/lib/auth'
import { useAlertas } from '@/features/alerts/use-alerts'
import { Logo, LogoFull } from './logo'

const SIDEBAR_COLLAPSED_KEY = 'labtrack-sidebar-collapsed'

interface NavItem {
  label: string
  icon: ComponentType<{ className?: string }>
  // Classe de animação do ícone no hover (ver "Animações de ícones" em index.css).
  animation: string
  to?: '/' | '/equipment' | '/loans' | '/students' | '/history' | '/alerts'
  badge?: number
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, animation: 'icon-pop', to: '/' },
  { label: 'Equipamentos', icon: Cpu, animation: 'icon-wiggle', to: '/equipment' },
  { label: 'Empréstimos', icon: ArrowLeftRight, animation: 'icon-nudge-right', to: '/loans' },
  { label: 'Alunos', icon: Users, animation: 'icon-lift', to: '/students' },
  { label: 'Histórico', icon: History, animation: 'icon-spin', to: '/history' },
  { label: 'Alertas', icon: Bell, animation: 'icon-ring', to: '/alerts' },
]

function NavRow({
  item,
  expanded,
  onSelect,
}: {
  item: NavItem
  expanded: boolean
  onSelect: (element: HTMLElement) => void
}) {
  const content = (
    <>
      <item.icon className={cn('size-5 shrink-0', item.animation)} />
      {expanded ? (
        <>
          <span className="flex-1 font-medium">{item.label}</span>
          {item.badge ? (
            <span className="text-xs text-sidebar-foreground/60">
              · {item.badge}
            </span>
          ) : null}
        </>
      ) : null}
    </>
  )

  const rowClassName = cn(
    'nav-item relative z-10 flex items-center gap-3 rounded-lg py-2.5 text-[15px] transition-colors duration-300',
    expanded ? 'px-3' : 'justify-center px-2'
  )

  if (!item.to) {
    return (
      <div
        className={cn(
          rowClassName,
          'cursor-default text-sidebar-foreground/50'
        )}
        title={expanded ? undefined : item.label}
      >
        {content}
      </div>
    )
  }

  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === '/' }}
      onClick={(event) => {
        // Ctrl/Cmd/Shift+clique abre em outra aba: o destaque fica onde está.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
        onSelect(event.currentTarget)
      }}
      // No item ativo o fundo vem do destaque deslizante, então o hover não pinta por cima dele.
      className={cn(
        rowClassName,
        'cursor-pointer text-sidebar-foreground/80 hover:text-sidebar-foreground not-data-[status=active]:hover:bg-sidebar-accent data-[status=active]:text-sidebar-primary-foreground'
      )}
      title={expanded ? undefined : item.label}
    >
      {content}
    </Link>
  )
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [hovering, setHovering] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { alertas } = useAlertas()

  function handleLogout() {
    clearToken()
    queryClient.clear()
    navigate({ to: '/login' })
  }

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed))
    } catch {
      // ignore storage failures (e.g. private browsing)
    }
  }, [collapsed])

  const expanded = !collapsed || hovering
  const pathname = useLocation({ select: (location) => location.pathname })
  const navRef = useRef<HTMLElement>(null)
  const indicatorRef = useRef<HTMLDivElement>(null)

  // Move o destaque até um item. Mexe direto no estilo (sem estado) pra não re-renderizar a
  // sidebar; na primeira medição ele aparece já no lugar, sem deslizar a partir do topo.
  function moverDestaque(target: HTMLElement | null) {
    const indicator = indicatorRef.current
    if (!indicator) return
    if (!target) {
      indicator.style.opacity = '0'
      return
    }

    const primeiraVez = indicator.dataset.ready !== 'true'
    if (primeiraVez) indicator.style.transition = 'none'
    indicator.style.transform = `translateY(${target.offsetTop}px)`
    indicator.style.height = `${target.offsetHeight}px`
    indicator.style.opacity = '1'
    if (primeiraVez) {
      void indicator.offsetHeight // força o reflow antes de religar a transição
      indicator.style.transition = ''
      indicator.dataset.ready = 'true'
    }
  }

  // Desliza já no clique (onSelect) e confirma quando a rota muda — o que também cobre
  // voltar/avançar do navegador e links de fora da sidebar.
  useLayoutEffect(() => {
    moverDestaque(
      navRef.current?.querySelector<HTMLElement>('.nav-item[data-status="active"]') ?? null
    )
  }, [pathname, expanded])

  return (
    <aside
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className={cn(
        'relative flex h-screen shrink-0 flex-col justify-between bg-sidebar px-4 py-5 text-sidebar-foreground transition-[width] duration-400 ',
        expanded ? 'w-72' : 'w-20'
      )}
    >
      {expanded ? (
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className="absolute right-3 top-3 shrink-0 cursor-pointer rounded-lg p-1.5 text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
          aria-label={expanded ? 'Recolher menu' : 'Expandir menu'}
        >
          <PanelLeftOpen 
            className={cn('size-5 transition-transform duration-200', expanded && 'rotate-180' )}
          /> 
        </button>
      ) : null}
      
      <div className="flex flex-col gap-6">
        <div
          className={cn(
            'flex flex-col gap-4',
            expanded ? 'px-2 pt-8' : 'items-center'
          )}
        >
          {expanded ? (
            <div className='flex justify-center px-4 py-4'>
              <LogoFull className="h-18 w-auto" />              
            </div>
          ) : (
            <div className='flex justify-center'>
              <Logo className="h-14 w-auto" />
            </div>
          )}

          {expanded ? (
            <div className="flex items-center gap-2 rounded-full bg-sidebar-accent px-3 py-2 text-sidebar-foreground/50">
              <Search className="size-4 shrink-0" />
              <span className="text-sm">Buscar</span>
            </div>
          ) : null}
        </div>

        <nav ref={navRef} className="relative flex flex-col gap-1.5">
          <div
            ref={indicatorRef}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-0 rounded-lg bg-sidebar-primary opacity-0 shadow-md shadow-sidebar-primary/30 transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          />
          {NAV_ITEMS.map((item) => (
            <NavRow
              key={item.label}
              item={item.to === '/alerts' ? { ...item, badge: alertas.length } : item}
              expanded={expanded}
              onSelect={moverDestaque}
            />
          ))}
        </nav>
      </div>
      <button type='button' onClick={handleLogout} className={cn(
        'flex items-center gap-2 rounded-lg py-2 px-2 transition-colors text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground',
        !expanded && 'justify-center px-0'
        )}
        aria-label="Sair"
        title={expanded ? undefined : 'Sair'}
      >
        <LogOut className="icon-nudge-right size-5 shrink-0" />
        {expanded ? <span className="text-sm">Sair da conta</span> : null}
      </button>
    </aside>
  )
}

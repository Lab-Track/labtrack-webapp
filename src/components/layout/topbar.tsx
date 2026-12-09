import { Bell, ChevronDown, LogOut } from 'lucide-react'
import { Link, useMatches, useNavigate } from '@tanstack/react-router'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { clearToken, getUsuario, iniciais } from '@/lib/auth'
import { useAlertas } from '@/features/alerts/use-alerts'

export function Topbar() {
  const matches = useMatches()
  const navigate = useNavigate()
  const { title, subtitle } = matches[matches.length - 1].staticData
  const usuario = getUsuario()
  const { alertas } = useAlertas()

  function handleLogout() {
    clearToken()
    navigate({ to: '/login' })
  }

  return (
    <header className="flex items-center gap-4 border-b border-border px-6 py-3">
      {title ? (
        <div>
          <h1 className="text-lg font-semibold text-foreground">{title}</h1>
            {subtitle ? (
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
        </div>
      ) : null}
      <div className="ml-auto flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="relative">
          <Link
            to="/alerts"
            aria-label={
              alertas.length > 0 ? `Alertas: ${alertas.length} pendente(s)` : 'Alertas'
            }
            title="Alertas"
          >
            <Bell className="icon-ring size-4" />
            {alertas.length > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white">
                {alertas.length > 9 ? '9+' : alertas.length}
              </span>
            ) : null}
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted"
            >
              <Avatar size="sm">
                <AvatarFallback>{iniciais(usuario.nome)}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-foreground">{usuario.nome}</span>
              <ChevronDown className="size-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
              <LogOut className="icon-nudge-right size-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

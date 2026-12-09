import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useState } from 'react'
import { User, Lock, ArrowRight, Info, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Logo, LogoFull } from '@/components/layout/logo'
import { nomeAPartirDoLogin, setToken, setUsuario } from '@/lib/auth'
import { autenticar } from '@/features/auth/api'
import { useResumoPublico } from '@/features/auth/public-summary'
import textureDots from '@/assets/login/texture-dots.svg'
import glowEllipse from '@/assets/login/glow-ellipse.svg'

export const Route = createFileRoute('/login')({
  component: Login,
})

const loginSchema = z.object({
  login: z.string().min(1, 'Informe o login'),
  password: z.string().min(6, 'A senha precisa ter no mínimo 6 caracteres'),
})

type LoginForm = z.infer<typeof loginSchema>

function Login() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const { data: resumo } = useResumoPublico()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  async function onSubmit(data: LoginForm) {
    try {
      const { token, name } = await autenticar(data)
      setToken(token)
      setUsuario({ login: data.login, nome: name || nomeAPartirDoLogin(data.login) })
      navigate({ to: '/' })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Não foi possível entrar.'
      )
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Painel esquerdo - institucional */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-sidebar p-8 text-secondary-foreground lg:flex">
        <img
          src={textureDots}
          alt=""
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />

        <LogoFull className="relative h-14 w-auto" />

        <div className="relative flex flex-col items-center gap-4 text-center">
          <div className="relative mb-1 flex size-24 items-center justify-center">
            <img
              src={glowEllipse}
              alt=""
              className="pointer-events-none absolute inset-0 size-full"
            />
            <Logo className="relative h-14 w-auto" />
          </div>
          <h1 className="text-h1 font-semibold">
            Controle, localize e{' '}
            <span className="text-primary">rastreie</span> cada equipamento
            do laboratório.
          </h1>
          <p className="max-w-md text-body text-muted-foreground">
            Empréstimos, devoluções e histórico dos equipamentos do
            laboratório em um só lugar — sincronizado com o app do técnico.
          </p>
        </div>

        {/* Números reais do laboratório; se a API não responder, os chips somem em vez de
            mostrar valores falsos. A altura fica reservada pra o layout não pular. */}
        <div className="relative flex min-h-7 flex-wrap justify-center gap-2">
          {resumo ? (
            <>
              <div className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-body-sm animate-in fade-in">
                <strong>{resumo.totalEquipamentos}</strong>{' '}
                {resumo.totalEquipamentos === 1 ? 'equipamento' : 'equipamentos'}
              </div>
              <div className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-body-sm animate-in fade-in">
                <strong>{resumo.emprestadosAgora}</strong>{' '}
                {resumo.emprestadosAgora === 1 ? 'emprestado agora' : 'emprestados agora'}
              </div>
              <div className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-body-sm animate-in fade-in">
                <strong>{resumo.pendencias}</strong>{' '}
                {resumo.pendencias === 1 ? 'pendência' : 'pendências'}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* Painel direito - form */}
      <div className="flex flex-1 items-center justify-center bg-muted p-4">
        <Card className="w-full max-w-sm p-5">
          <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-primary-soft">
            <Logo className="h-6 w-auto" />
          </div>

          <h2 className="text-h2 font-semibold">Entrar</h2>
          <p className="mb-4 text-body-sm text-muted-foreground">
            Acesso restrito a técnicos de laboratório cadastrados.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="login" className="text-body-sm text-muted-foreground">
                Login
              </Label>
              <div className="relative">
                <User className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-placeholder" />
                <Input
                  id="login"
                  type="text"
                  placeholder="tecnico.teste"
                  className="pl-8"
                  aria-invalid={!!errors.login}
                  {...register('login')}
                />
              </div>
              {errors.login && (
                <span className="text-body-sm text-destructive">
                  {errors.login.message}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-body-sm text-muted-foreground">
                  Senha
                </Label>
                <a href="#" className="text-body-sm text-primary hover:underline">
                  Esqueci minha senha
                </a>
              </div>
              <div className="relative">
                <Lock className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-placeholder" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="pr-9 pl-8"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-placeholder transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? (
                    <EyeOff key="ocultar" className="icon-swap size-4" />
                  ) : (
                    <Eye key="mostrar" className="icon-swap size-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <span className="text-body-sm text-destructive">
                  {errors.password.message}
                </span>
              )}
            </div>

            <Button type="submit" disabled={isSubmitting} className="mt-1">
              {isSubmitting ? 'Entrando...' : (
                <>
                  Entrar <ArrowRight className="icon-nudge-right size-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-4 flex gap-1 rounded-md border border-dashed border-border bg-muted p-2 text-body-sm text-muted-foreground">
            <Info className="size-4 shrink-0" />
            <span>
              Protótipo de validação — clique em "Entrar" com os dados
              preenchidos para ver o painel web.
            </span>
          </div>

          <p className="mt-4 text-center text-caption text-muted-foreground">
            LabTrack © 2026 · Apenas técnicos autenticados registram
            empréstimos e devoluções
          </p>
        </Card>
      </div>
    </div>
  )
}
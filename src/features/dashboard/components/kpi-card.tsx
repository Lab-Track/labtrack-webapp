import type { ComponentType } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function KpiCard({
  icon: Icon,
  iconClassName,
  label,
  value,
  caption,
}: {
  icon: ComponentType<{ className?: string }>
  iconClassName: string
  label: string
  value: number | string
  caption: string
}) {
  return (
    <Card className="gap-3 p-4">
      <div className={cn('flex size-9 items-center justify-center rounded-lg', iconClassName)}>
        <Icon className="size-4" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{caption}</p>
    </Card>
  )
}

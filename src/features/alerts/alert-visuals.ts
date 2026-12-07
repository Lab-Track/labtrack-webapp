import { AlertTriangle, CalendarClock, Wrench, type LucideIcon } from 'lucide-react'
import type { TipoAlerta } from './types'

export const ALERT_VISUALS: Record<TipoAlerta, { icon: LucideIcon; iconClassName: string }> = {
  ATRASO: { icon: AlertTriangle, iconClassName: 'bg-[#FDE2E5] text-[#D6293E]' },
  MANUTENCAO: { icon: Wrench, iconClassName: 'bg-[#FEF3C7] text-[#B4740E]' },
  PROXIMA: { icon: CalendarClock, iconClassName: 'bg-[#EDEEFF] text-[#6C5CE7]' },
}

import { createFileRoute } from '@tanstack/react-router'
import { AlertsPage } from '@/features/alerts/components/alerts-page'

export const Route = createFileRoute('/_app/alerts/')({
  staticData: {
    title: 'Alertas',
    subtitle: 'Empréstimos em atraso e pendências que precisam de atenção.',
  },
  component: AlertsPage,
})

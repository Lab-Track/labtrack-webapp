import { createFileRoute } from '@tanstack/react-router'
import { HistoryPage } from '@/features/history/components/history-page'

export const Route = createFileRoute('/_app/history/')({
  staticData: {
    title: 'Histórico',
    subtitle: 'Todas as retiradas e devoluções registradas no laboratório.',
  },
  component: HistoryPage,
})

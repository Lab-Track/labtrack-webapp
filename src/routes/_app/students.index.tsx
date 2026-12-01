import { createFileRoute } from '@tanstack/react-router'
import { StudentListPage } from '@/features/students/components/student-list-page'

export const Route = createFileRoute('/_app/students/')({
  staticData: {
    title: 'Alunos',
    subtitle: 'Alunos cadastrados a partir da matrícula — chave única no sistema.',
  },
  component: StudentListPage,
})

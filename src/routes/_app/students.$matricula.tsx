import { createFileRoute } from '@tanstack/react-router'
import { StudentProfilePage } from '@/features/students/components/student-profile-page'

export const Route = createFileRoute('/_app/students/$matricula')({
  staticData: {
    title: 'Perfil do aluno',
  },
  component: StudentProfileRoute,
})

function StudentProfileRoute() {
  const { matricula } = Route.useParams()
  return <StudentProfilePage matricula={matricula} />
}

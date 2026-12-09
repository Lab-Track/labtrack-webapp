import { Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useExcluirAluno } from '../use-student-loans'
import type { AlunoDetalhe } from '../types'

export function StudentDangerZone({
  aluno,
  temEmprestimoAtivo,
}: {
  aluno: AlunoDetalhe
  temEmprestimoAtivo: boolean
}) {
  const excluir = useExcluirAluno(aluno.id)

  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <h2 className="mb-1 text-sm font-semibold text-foreground">Zona de risco</h2>
      <p className="mb-3 text-sm text-muted-foreground">
        Alunos com empréstimo em andamento não podem ser excluídos. Devolva o(s) equipamento(s)
        antes de excluir o cadastro.
      </p>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="destructive"
            className="mt-2 w-full justify-start"
            disabled={temEmprestimoAtivo || excluir.isPending}
          >
            <Trash2 className="icon-shake size-4" />
            Excluir aluno
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir aluno?</AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação não pode ser desfeita. O aluno "{aluno.nome}" e seu histórico de
              empréstimos já concluídos serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => excluir.mutate()}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

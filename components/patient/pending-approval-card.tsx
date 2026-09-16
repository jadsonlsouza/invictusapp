import Link from 'next/link'

export function PendingApprovalCard({ status }: { status: 'pending' | 'rejected' }) {
  const pending = status === 'pending'

  return (
    <section className="pending-approval-card" aria-label={pending ? 'Acesso em análise' : 'Solicitação não aprovada'}>
      <p className="clinical-kicker">CONSULTORIA INVICTUS</p>
      <h1>{pending ? 'Acesso em análise' : 'Seu acesso pessoal está ativo'}</h1>
      <p>{pending
        ? 'Suas metas e hábitos já estão disponíveis. O acompanhamento clínico será liberado quando sua solicitação for aprovada.'
        : 'Seu acesso pessoal continua disponível para metas e hábitos. Se quiser retomar o acompanhamento clínico, entre em contato com a Consultoria Invictus.'}
      </p>
      <Link className="pending-approval-link" href="/paciente">Ir para minhas metas e hábitos</Link>
    </section>
  )
}

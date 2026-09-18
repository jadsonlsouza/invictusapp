export default function PatientLoading() {
  return (
    <div role="status" aria-label="Carregando tela" aria-busy="true" className="max-w-5xl mx-auto p-4 md:p-8 space-y-6">
      <span className="sr-only">Carregando sua próxima tela…</span>
      <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
        <div className="space-y-3">
          <div className="h-3 w-28 rounded bg-slate-800" />
          <div className="h-8 w-3/5 max-w-80 rounded-lg bg-slate-800" />
          <div className="h-4 w-4/5 max-w-96 rounded bg-slate-900" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-28 rounded-2xl border border-slate-800 bg-slate-900/70" />
          ))}
        </div>
        <div className="h-64 rounded-3xl border border-slate-800 bg-slate-900/70" />
      </div>
    </div>
  )
}

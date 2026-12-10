export function ResourcePage({ title, subtitle, toolbar, resource, feedback, children }) {
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {toolbar}
      </header>
      {resource.error && (
        <div
          role="alert"
          className="notice notice-red flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <p className="font-semibold">Não foi possível carregar esta tela</p>
            <p className="mt-1">{resource.error}</p>
          </div>
          <button
            type="button"
            className="btn-secondary btn-small text-foreground"
            onClick={() => resource.reload()}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {feedback && (
        <p
          role={feedback.failed ? 'alert' : 'status'}
          className={feedback.failed ? 'notice notice-red' : 'notice notice-green'}
        >
          {feedback.text}
        </p>
      )}
      {!resource.data && !resource.error && (
        <p role="status" className="panel p-5 text-sm text-muted">
          Carregando…
        </p>
      )}
      {resource.data && children(resource.data)}
    </section>
  );
}

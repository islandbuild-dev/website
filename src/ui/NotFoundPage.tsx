export function NotFoundPage() {
  return (
    <main className="wrap section">
      <h1>Page not found.</h1>
      <p lang="es">Página no encontrada.</p>
      <p>
        <a className="primary" href="/">English →</a>{' '}
        <a className="secondary" href="/es/" lang="es">Español →</a>
      </p>
    </main>
  );
}

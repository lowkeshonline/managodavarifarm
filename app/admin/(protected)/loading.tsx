export default function AdminProtectedLoading() {
  return (
    <div className="admin-page">
      <div className="admin-loading" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        Loading admin page…
      </div>
    </div>
  );
}

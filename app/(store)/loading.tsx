export default function StoreLoading() {
  return (
    <div className="page-shell">
      <div className="container">
        <div className="cart-loading" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          Loading page…
        </div>
      </div>
    </div>
  );
}

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="spinner-container">
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" />
        {message && (
          <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';

export default function Register() {
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <h1>Create an account</h1>
        <p className="subtitle">Choose how you'd like to join DentalStaff</p>

        <div className="register-choice-grid">
          <Link to="/register/user" className="register-choice-card">
            <div className="icon">👤</div>
            <h3>Dental Professional</h3>
            <p>Find dental jobs, manage qualifications, and connect with clinics</p>
          </Link>
          <Link to="/register/business" className="register-choice-card">
            <div className="icon">🏥</div>
            <h3>Dental Clinic</h3>
            <p>Post jobs, find qualified staff, and grow your dental practice</p>
          </Link>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

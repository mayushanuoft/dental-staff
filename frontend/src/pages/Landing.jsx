import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Landing() {
  const { isAuthenticated, role } = useAuth();

  return (
    <div>
      <div className="landing-hero">
        <h1>Dental Staffing Made Simple</h1>
        <p>
          Connect dental professionals with top clinics. Find the perfect job or
          hire qualified dental staff with ease.
        </p>
        <div className="landing-hero-actions">
          {!isAuthenticated ? (
            <>
              <Link to="/register/user" className="btn btn-lg" style={{ background: 'white', color: 'var(--primary)' }}>
                Join as Professional
              </Link>
              <Link to="/register/business" className="btn btn-lg btn-outline" style={{ borderColor: 'white', color: 'white' }}>
                Register Your Clinic
              </Link>
            </>
          ) : role === 'REGULAR' ? (
            <Link to="/jobs" className="btn btn-lg" style={{ background: 'white', color: 'var(--primary)' }}>
              Browse Jobs
            </Link>
          ) : role === 'BUSINESS' ? (
            <Link to="/business/jobs" className="btn btn-lg" style={{ background: 'white', color: 'var(--primary)' }}>
              Manage Jobs
            </Link>
          ) : (
            <Link to="/admin/users" className="btn btn-lg" style={{ background: 'white', color: 'var(--primary)' }}>
              Admin Panel
            </Link>
          )}
          <Link to="/businesses" className="btn btn-lg btn-outline" style={{ borderColor: 'white', color: 'white' }}>
            Browse Clinics
          </Link>
        </div>
      </div>

      <div className="landing-section">
        <h2>Why DentalStaff?</h2>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">🦷</div>
            <h3>Specialized Platform</h3>
            <p>Built exclusively for the dental industry. Find roles like hygienists, assistants, receptionists, and more.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Fast Matching</h3>
            <p>Our smart matching system connects you with the right opportunities or candidates quickly and efficiently.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🔒</div>
            <h3>Verified Clinics</h3>
            <p>All dental clinics are verified by our admin team, ensuring you connect with legitimate employers.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">💬</div>
            <h3>Real-time Negotiation</h3>
            <p>Negotiate terms directly through our live chat system before committing to a position.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📋</div>
            <h3>Qualification Tracking</h3>
            <p>Upload and manage your qualifications. Employers can verify your credentials before hiring.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📍</div>
            <h3>Location-Based Search</h3>
            <p>Find jobs near you with our distance-based search and ETA calculation features.</p>
          </div>
        </div>
      </div>

      <div style={{ background: 'var(--primary)', color: 'white', textAlign: 'center', padding: '3rem 1rem' }}>
        <h2 style={{ color: 'white', marginBottom: '1rem' }}>Ready to get started?</h2>
        <p style={{ opacity: 0.9, marginBottom: '1.5rem', maxWidth: 500, margin: '0 auto 1.5rem' }}>
          Join the dental professionals and clinics already using DentalStaff.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {!isAuthenticated && (
            <>
              <Link to="/register" className="btn btn-lg" style={{ background: 'white', color: 'var(--primary)' }}>
                Get Started Free
              </Link>
              <Link to="/login" className="btn btn-lg btn-outline" style={{ borderColor: 'white', color: 'white' }}>
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>

      <footer style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem', borderTop: '1px solid var(--border)' }}>
        <p>&copy; 2026 DentalStaff. All rights reserved.</p>
      </footer>
    </div>
  );
}

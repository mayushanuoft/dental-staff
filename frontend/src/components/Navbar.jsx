import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useEffect, useState } from 'react';
import { getMyNegotiation } from '../api/negotiations.js';

export default function Navbar() {
  const { isAuthenticated, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [hasNegotiation, setHasNegotiation] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close menu on navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isAuthenticated && (role === 'REGULAR' || role === 'BUSINESS')) {
      const check = async () => {
        try {
          const res = await getMyNegotiation();
          setHasNegotiation(!!res.data.negotiation);
        } catch {
          setHasNegotiation(false);
        }
      };
      check();
      const interval = setInterval(check, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, role]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          DentalStaff
        </Link>
        <button
          className={`navbar-hamburger${menuOpen ? ' open' : ''}`}
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          <span />
          <span />
          <span />
        </button>
        <ul className={`navbar-links${menuOpen ? ' open' : ''}`}>
          {!isAuthenticated && (
            <>
              <li><NavLink to="/">Home</NavLink></li>
              <li><NavLink to="/businesses">Businesses</NavLink></li>
              <li><NavLink to="/login">Login</NavLink></li>
              <li>
                <NavLink to="/register" className="btn btn-primary btn-sm">
                  Register
                </NavLink>
              </li>
            </>
          )}

          {isAuthenticated && role === 'REGULAR' && (
            <>
              <li><NavLink to="/">Home</NavLink></li>
              <li><NavLink to="/jobs">Browse Jobs</NavLink></li>
              <li><NavLink to="/my-jobs">My Jobs</NavLink></li>
              <li><NavLink to="/invitations">Invitations</NavLink></li>
              <li><NavLink to="/interests">My Interests</NavLink></li>
              <li><NavLink to="/qualifications">Qualifications</NavLink></li>
              <li><NavLink to="/profile">My Profile</NavLink></li>
              {hasNegotiation && (
                <li>
                  <NavLink to="/negotiation">
                    Negotiation
                    <span className="negotiation-dot" />
                  </NavLink>
                </li>
              )}
              <li>
                <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </>
          )}

          {isAuthenticated && role === 'BUSINESS' && (
            <>
              <li><NavLink to="/">Home</NavLink></li>
              <li><NavLink to="/businesses">Businesses</NavLink></li>
              <li><NavLink to="/business/jobs">My Jobs</NavLink></li>
              <li><NavLink to="/business/profile">My Profile</NavLink></li>
              {hasNegotiation && (
                <li>
                  <NavLink to="/negotiation">
                    Negotiation
                    <span className="negotiation-dot" />
                  </NavLink>
                </li>
              )}
              <li>
                <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </>
          )}

          {isAuthenticated && role === 'ADMIN' && (
            <>
              <li><NavLink to="/admin/users">Users</NavLink></li>
              <li><NavLink to="/admin/businesses">Businesses</NavLink></li>
              <li><NavLink to="/admin/position-types">Position Types</NavLink></li>
              <li><NavLink to="/admin/qualifications">Qualifications</NavLink></li>
              <li><NavLink to="/admin/system">System</NavLink></li>
              <li>
                <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}

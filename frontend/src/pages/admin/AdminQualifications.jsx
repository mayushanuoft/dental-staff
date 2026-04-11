import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listQualifications } from '../../api/qualifications.js';
import { getUser } from '../../api/users.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

const BACKEND = 'http://localhost:3000';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString();
}

export default function AdminQualifications() {
  const navigate = useNavigate();
  const [qualifications, setQualifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userModalLoading, setUserModalLoading] = useState(false);
  const limit = 15;

  const handleUserClick = async (userId) => {
    setUserModalLoading(true);
    setSelectedUser(null);
    try {
      const res = await getUser(userId);
      setSelectedUser(res.data);
    } catch {
      setSelectedUser({ error: 'Failed to load user.' });
    } finally {
      setUserModalLoading(false);
    }
  };

  const fetchQualifications = async (pg, kw, status) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit };
      if (status) params.status = status;
      if (kw.trim()) params.keyword = kw.trim();
      const res = await listQualifications(params);
      const data = res.data;
      setQualifications(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load qualifications.');
    } finally {
      setLoading(false);
    }
  };

  // Debounce: auto-search 300ms after typing stops
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchQualifications(1, searchInput, statusFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Re-fetch when page or status filter changes
  useEffect(() => {
    fetchQualifications(page, keyword, statusFilter);
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput.trim());
    setPage(1);
    fetchQualifications(1, searchInput, statusFilter);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setKeyword('');
    setPage(1);
    fetchQualifications(1, '', statusFilter);
  };

  const getStatusBadge = (status) => {
    const map = { submitted: 'pending', revised: 'pending', approved: 'approved', rejected: 'rejected' };
    return map[status] || 'pending';
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Qualification Reviews</h1>
      </div>

      <div className="filter-bar" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', flex: '60' }}>
          <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
            <label htmlFor="qualification-keyword-search">Search</label>
            <input
              id="qualification-keyword-search"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Name, phone, or email"
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
          <button type="button" className="btn btn-ghost" onClick={handleClearSearch}>Clear</button>
        </form>

        <div className="form-group" style={{ flex: '40', marginBottom: 0 }}>
          <label>Status</label>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="submitted">Submitted</option>
            <option value="revised">Revised</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : qualifications.length === 0 ? (
        <div className="empty-state">
          <p>No {statusFilter.toLowerCase() || ''} qualifications found.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Position Type</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {qualifications.map((q) => (
                  <tr key={q.id}>
                    <td>
                      {q.user ? (
                        <button
                          className="btn-link"
                          style={{ background: 'none', border: 'none', padding: 0, color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline', fontWeight: 500 }}
                          onClick={() => handleUserClick(q.user.id)}
                        >
                          {q.user.first_name} {q.user.last_name}
                        </button>
                      ) : `User #${q.userId}`}
                    </td>
                    <td>{q.position_type?.name || `Type #${q.position_type_id}`}</td>
                    <td>
                      <span className={`badge badge-${getStatusBadge(q.status)}`}>
                        {q.status}
                      </span>
                    </td>
                    <td>{formatDate(q.createdAt)}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => navigate(`/admin/qualifications/${q.id}`)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {(selectedUser !== null || userModalLoading) && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: 560, minHeight: 440, margin: '1rem', position: 'relative', padding: '1.5rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedUser(null)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              ✕
            </button>

            {userModalLoading ? (
              <LoadingSpinner />
            ) : selectedUser?.error ? (
              <p style={{ color: 'var(--danger)' }}>{selectedUser.error}</p>
            ) : (
              <>
                <div className="admin-user-modal-header">
                  {selectedUser.avatar ? (
                    <img src={`${BACKEND}${selectedUser.avatar}`} alt="avatar" className="admin-user-modal-avatar" />
                  ) : (
                    <div className="admin-user-modal-avatar admin-user-modal-avatar-fallback">👤</div>
                  )}
                  <div>
                    <h2 style={{ margin: 0 }}>{selectedUser.first_name} {selectedUser.last_name}</h2>
                    <span className={`badge badge-${selectedUser.suspended ? 'suspended' : 'active'}`}>
                      {selectedUser.suspended ? 'Suspended' : 'Active'}
                    </span>
                  </div>
                </div>

                <div className="admin-user-modal-grid">
                  {[
                    ['Email', selectedUser.email],
                    ['Phone', selectedUser.phone_number || '—'],
                    ['Address', selectedUser.postal_address || '—'],
                    ['Birthday', selectedUser.birthday || '—'],
                    ['Activated', selectedUser.activated ? 'Yes' : 'No'],
                    ['Available', selectedUser.available ? 'Yes' : 'No'],
                    ['Member Since', formatDate(selectedUser.createdAt)],
                    ['Role', selectedUser.role],
                  ].map(([label, value]) => (
                    <div key={label} className="admin-user-modal-field">
                      <div className="admin-user-modal-label">{label}</div>
                      <div className="admin-user-modal-value">{value}</div>
                    </div>
                  ))}
                </div>

                <div className="admin-user-modal-section">
                  <div className="admin-user-modal-label" style={{ marginBottom: '0.5rem' }}>Resume</div>
                  {selectedUser.resume ? (
                    <a
                      href={`${BACKEND}${selectedUser.resume}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                    >
                      View Resume
                    </a>
                  ) : (
                    <div className="admin-user-modal-empty">No resume uploaded.</div>
                  )}
                </div>

                {selectedUser.biography && (
                  <div className="admin-user-modal-section">
                    <div className="admin-user-modal-label" style={{ marginBottom: '0.375rem' }}>Biography</div>
                    <p className="admin-user-modal-biography">{selectedUser.biography}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

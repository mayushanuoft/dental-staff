import { useState, useEffect } from 'react';
import { getAllUsers, getUser, suspendUser } from '../../api/users.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

const BACKEND = 'http://localhost:3000';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString();
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({ suspended: '' });
  const [searchInput, setSearchInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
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

  const fetchUsers = async (pg, kw, suspended) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit };
      if (suspended !== '') params.suspended = suspended === 'true';
      if (kw.trim()) params.keyword = kw.trim();
      const res = await getAllUsers(params);
      const data = res.data;
      setUsers(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  // Debounce: auto-search 300ms after typing stops
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchUsers(1, searchInput, filters.suspended);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Re-fetch when page or suspended filter changes
  useEffect(() => {
    fetchUsers(page, keyword, filters.suspended);
  }, [page, filters]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput.trim());
    setPage(1);
    fetchUsers(1, searchInput, filters.suspended);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setKeyword('');
    setPage(1);
    fetchUsers(1, '', filters.suspended);
  };

  const handleSuspend = async (userId, suspend) => {
    setActionLoading(userId);
    setError('');
    try {
      await suspendUser(userId, suspend);
      setSuccess(`User ${suspend ? 'suspended' : 'unsuspended'} successfully.`);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, suspended: suspend } : u));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Manage Users</h1>
      </div>

      <div className="filter-bar">
        <form onSubmit={handleSearchSubmit} className="form-group" style={{ minWidth: 280 }}>
          <label htmlFor="admin-user-keyword-search">Search</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              id="admin-user-keyword-search"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Name, email, phone..."
            />
            <button type="submit" className="btn btn-secondary">Search</button>
            <button type="button" className="btn btn-ghost" onClick={handleClearSearch}>Clear</button>
          </div>
        </form>

        <div className="form-group">
          <label>Suspended</label>
          <select value={filters.suspended} onChange={(e) => { setFilters((f) => ({ ...f, suspended: e.target.value })); setPage(1); }}>
            <option value="">All</option>
            <option value="true">Suspended</option>
            <option value="false">Active</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : users.length === 0 ? (
        <div className="empty-state"><p>No users found.</p></div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Activated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleUserClick(u.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: 'var(--primary)',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        {u.first_name} {u.last_name}
                      </button>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.phone_number || '—'}</td>
                    <td>
                      <span className={`badge badge-${u.suspended ? 'suspended' : 'active'}`}>
                        {u.suspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${u.activated ? 'approved' : 'pending'}`}>
                        {u.activated ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td>
                      {u.suspended ? (
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => handleSuspend(u.id, false)}
                          disabled={actionLoading === u.id}
                        >
                          {actionLoading === u.id ? '...' : 'Unsuspend'}
                        </button>
                      ) : (
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleSuspend(u.id, true)}
                          disabled={actionLoading === u.id}
                        >
                          {actionLoading === u.id ? '...' : 'Suspend'}
                        </button>
                      )}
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

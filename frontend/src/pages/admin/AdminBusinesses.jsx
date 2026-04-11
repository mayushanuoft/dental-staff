import { useState, useEffect } from 'react';
import { getBusiness, listBusinesses, verifyBusiness } from '../../api/businesses.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

const BACKEND = 'http://localhost:3000';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString();
}

export default function AdminBusinesses() {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [businessModalLoading, setBusinessModalLoading] = useState(false);
  const limit = 15;

  const handleBusinessClick = async (businessId) => {
    setBusinessModalLoading(true);
    setSelectedBusiness(null);
    try {
      const res = await getBusiness(businessId);
      setSelectedBusiness(res.data);
    } catch {
      setSelectedBusiness({ error: 'Failed to load business.' });
    } finally {
      setBusinessModalLoading(false);
    }
  };

  const fetchBusinesses = async (pg, kw, verified) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit };
      if (verified !== '') params.verified = verified === 'true';
      if (kw.trim() !== '') params.keyword = kw.trim();
      const res = await listBusinesses(params);
      const data = res.data;
      setBusinesses(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load businesses.');
    } finally {
      setLoading(false);
    }
  };

  // Debounce: auto-search 300ms after typing stops
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchBusinesses(1, keywordInput, verifiedFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  // Re-fetch when page or verified filter changes
  useEffect(() => {
    fetchBusinesses(page, keyword, verifiedFilter);
  }, [page, verifiedFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = keywordInput.trim();
    setKeyword(trimmed);
    setPage(1);
    fetchBusinesses(1, keywordInput, verifiedFilter);
  };

  const handleVerify = async (businessId, verified) => {
    setActionLoading(businessId);
    setError('');
    try {
      await verifyBusiness(businessId, verified);
      setSuccess(`Business ${verified ? 'verified' : 'unverified'} successfully.`);
      setBusinesses((prev) => prev.map((b) => b.id === businessId ? { ...b, verified } : b));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update business.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Manage Businesses</h1>
      </div>

      <div className="filter-bar" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', flex: '60' }}>
          <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
            <label>Search</label>
            <input
              type="text"
              placeholder="Name, owner, email, phone..."
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
        </form>
        <div className="form-group" style={{ flex: '40', marginBottom: 0 }}>
          <label>Verification Status</label>
          <select value={verifiedFilter} onChange={(e) => { setVerifiedFilter(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="true">Verified</option>
            <option value="false">Unverified</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : businesses.length === 0 ? (
        <div className="empty-state"><p>No businesses found.</p></div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Owner</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleBusinessClick(b.id)}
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
                        {b.business_name}
                      </button>
                    </td>
                    <td>{b.owner_name || '—'}</td>
                    <td>{b.email}</td>
                    <td>{b.phone_number || '—'}</td>
                    <td>
                      <span className={`badge badge-${b.verified ? 'verified' : 'unverified'}`}>
                        {b.verified ? 'Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td>
                      {b.verified ? (
                        <button
                          className="btn btn-sm btn-secondary"
                          style={{ width: '88px' }}
                          onClick={() => handleVerify(b.id, false)}
                          disabled={actionLoading === b.id}
                        >
                          {actionLoading === b.id ? '...' : 'Unverify'}
                        </button>
                      ) : (
                        <button
                          className="btn btn-sm btn-success"
                          style={{ width: '88px' }}
                          onClick={() => handleVerify(b.id, true)}
                          disabled={actionLoading === b.id}
                        >
                          {actionLoading === b.id ? '...' : 'Verify'}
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

      {(selectedBusiness !== null || businessModalLoading) && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setSelectedBusiness(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: 560, minHeight: 440, margin: '1rem', position: 'relative', padding: '1.5rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedBusiness(null)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              ✕
            </button>

            {businessModalLoading ? (
              <LoadingSpinner />
            ) : selectedBusiness?.error ? (
              <p style={{ color: 'var(--danger)' }}>{selectedBusiness.error}</p>
            ) : (
              <>
                <div className="admin-user-modal-header">
                  {selectedBusiness.avatar ? (
                    <img src={`${BACKEND}${selectedBusiness.avatar}`} alt="avatar" className="admin-user-modal-avatar" />
                  ) : (
                    <div className="admin-user-modal-avatar admin-user-modal-avatar-fallback">🏥</div>
                  )}
                  <div>
                    <h2 style={{ margin: 0 }}>{selectedBusiness.business_name}</h2>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.375rem' }}>
                      <span className={`badge badge-${selectedBusiness.verified ? 'verified' : 'unverified'}`}>
                        {selectedBusiness.verified ? 'Verified' : 'Unverified'}
                      </span>
                      <span className={`badge badge-${selectedBusiness.activated ? 'approved' : 'pending'}`}>
                        {selectedBusiness.activated ? 'Activated' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="admin-user-modal-grid">
                  {[
                    ['Owner', selectedBusiness.owner_name || '—'],
                    ['Email', selectedBusiness.email || '—'],
                    ['Phone', selectedBusiness.phone_number || '—'],
                    ['Address', selectedBusiness.postal_address || '—'],
                    ['Latitude', selectedBusiness.location?.lat ?? '—'],
                    ['Longitude', selectedBusiness.location?.lon ?? '—'],
                    ['Member Since', formatDate(selectedBusiness.createdAt)],
                    ['Role', selectedBusiness.role || 'business'],
                  ].map(([label, value]) => (
                    <div key={label} className="admin-user-modal-field">
                      <div className="admin-user-modal-label">{label}</div>
                      <div className="admin-user-modal-value">{value}</div>
                    </div>
                  ))}
                </div>

                {selectedBusiness.biography && (
                  <div className="admin-user-modal-section">
                    <div className="admin-user-modal-label" style={{ marginBottom: '0.375rem' }}>Biography</div>
                    <p className="admin-user-modal-biography">{selectedBusiness.biography}</p>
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

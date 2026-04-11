import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listBusinesses } from '../../api/businesses.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

export default function BusinessList() {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const limit = 12;

  const fetchBusinesses = async (pg, kw, verified) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit };
      if (verified !== '') params.verified = verified === 'true';
      if (kw.trim()) params.keyword = kw.trim();
      const res = await listBusinesses(params);
      const data = res.data;
      setBusinesses(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch (err) {
      setError('Failed to load businesses.');
    } finally {
      setLoading(false);
    }
  };

  // Debounce: auto-search 300ms after typing stops
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchBusinesses(1, searchInput, verifiedFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Re-fetch when page or verified filter changes
  useEffect(() => {
    fetchBusinesses(page, keyword, verifiedFilter);
  }, [page, verifiedFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput.trim());
    setPage(1);
    fetchBusinesses(1, searchInput, verifiedFilter);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setKeyword('');
    setPage(1);
    fetchBusinesses(1, '', verifiedFilter);
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Dental Clinics</h1>
      </div>

      <div className="filter-bar" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', flex: '60' }}>
          <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
            <label htmlFor="business-keyword-search">Search by Keyword</label>
            <input
              id="business-keyword-search"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Clinic name, phone, address..."
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
          <button type="button" className="btn btn-ghost" onClick={handleClearSearch}>Clear</button>
        </form>

        <div className="form-group" style={{ flex: '40', marginBottom: 0 }}>
          <label>Verification Status</label>
          <select value={verifiedFilter} onChange={(e) => { setVerifiedFilter(e.target.value); setPage(1); }}>
            <option value="">All Clinics</option>
            <option value="true">Verified Only</option>
            <option value="false">Unverified</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : businesses.length === 0 ? (
        <div className="empty-state">
          <p>No businesses found.</p>
        </div>
      ) : (
        <div className="grid-3">
          {businesses.map((biz) => (
            <Link
              key={biz.id}
              to={`/businesses/${biz.id}`}
              style={{ textDecoration: 'none' }}
            >
              <div className="card" style={{ cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                onMouseEnter={(e) => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'var(--shadow)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                  {biz.avatar ? (
                    <img src={`http://localhost:3000${biz.avatar}`} alt={biz.business_name} style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                      🏥
                    </div>
                  )}
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text)' }}>{biz.business_name}</div>
                    {biz.verified !== undefined && (
                      <span className={`badge badge-${biz.verified ? 'verified' : 'unverified'}`}>
                        {biz.verified ? 'Verified' : 'Unverified'}
                      </span>
                    )}
                  </div>
                </div>
                {biz.postal_address && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    📍 {biz.postal_address}
                  </p>
                )}
                {biz.phone_number && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    📞 {biz.phone_number}
                  </p>
                )}
                {biz.biography && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {biz.biography}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

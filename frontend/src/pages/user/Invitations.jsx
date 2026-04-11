import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyInvitations } from '../../api/users.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

export default function Invitations() {
  const navigate = useNavigate();
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const fetchInvitations = async (pg = 1) => {
    setLoading(true);
    try {
      const res = await getMyInvitations(pg, limit);
      const data = res.data;
      setInvitations(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load invitations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations(page);
  }, [page]);

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>My Invitations</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : invitations.length === 0 ? (
        <div className="empty-state">
          <p>No invitations yet.</p>
          <p style={{ fontSize: '0.875rem' }}>When a clinic invites you to a job, it will appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="card"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/jobs/${inv.id}`)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <p style={{ fontWeight: 600, color: 'var(--primary)', marginBottom: '0.25rem' }}>
                    {inv.position_type?.name || 'Position'}
                  </p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    {inv.business?.business_name || 'Unknown Clinic'}
                  </p>
                </div>
                <span className={`badge badge-${(inv.status || 'open').toLowerCase()}`}>
                  {inv.status || 'OPEN'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <span>💰 {inv.salary_min && inv.salary_max ? `$${inv.salary_min} - $${inv.salary_max}/hr` : 'N/A'}</span>
                <span>📅 {formatDate(inv.start_time)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

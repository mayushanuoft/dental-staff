import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyInterests } from '../../api/users.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

export default function Interests() {
  const navigate = useNavigate();
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const fetchInterests = async (pg = 1) => {
    setLoading(true);
    try {
      const res = await getMyInterests(pg, limit);
      const data = res.data;
      setInterests(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load interests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterests(page);
  }, [page]);

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>My Interests</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : interests.length === 0 ? (
        <div className="empty-state">
          <p>You haven't expressed interest in any jobs yet.</p>
          <button className="btn btn-primary" onClick={() => navigate('/jobs')}>
            Browse Jobs
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {interests.map((item) => {
            const job = item.job;
            return (
              <div
                key={item.interest_id}
                className="card"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/jobs/${job.id}`)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <p style={{ fontWeight: 600, color: 'var(--primary)', marginBottom: '0.25rem' }}>
                      {job.position_type?.name || 'Position'}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      {job.business?.business_name || 'Unknown Clinic'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {item.mutual && (
                      <span className="badge badge-approved">Mutual Interest</span>
                    )}
                    <span className={`badge badge-${(job.status || 'open').toLowerCase()}`}>
                      {job.status || 'OPEN'}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span>💰 {job.salary_min && job.salary_max ? `$${job.salary_min} - $${job.salary_max}/hr` : 'N/A'}</span>
                  <span>📅 {formatDate(job.start_time)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

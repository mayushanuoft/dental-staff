import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getMyJobs } from '../../api/businesses.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

export default function BusinessJobs() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const limit = 10;

  const fetchJobs = async (pg = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit };
      if (statusFilter) params.status = statusFilter;
      const res = await getMyJobs(params);
      const data = res.data;
      setJobs(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs(page);
  }, [page, statusFilter]);

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>My Jobs</h1>
        <Link to="/business/jobs/create" className="btn btn-primary">+ Post New Job</Link>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <label>Status Filter</label>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Jobs</option>
            <option value="OPEN">Open</option>
            <option value="FILLED">Filled</option>
            <option value="EXPIRED">Expired</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : jobs.length === 0 ? (
        <div className="empty-state">
          <p>No jobs found.</p>
          <Link to="/business/jobs/create" className="btn btn-primary">Post Your First Job</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {jobs.map((job) => (
            <div key={job.id} className="card" style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/business/jobs/${job.id}`)}>
              {(() => {
                const normalizedStatus = (job.status || 'open').toLowerCase();
                const isOpen = normalizedStatus === 'open';
                const isFilled = normalizedStatus === 'filled';
                return (
                  <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div>
                  <p style={{ fontWeight: 600, color: 'var(--primary)', marginBottom: '0.25rem' }}>
                    {job.position_type?.name || 'Position'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className={`badge badge-${(job.status || 'open').toLowerCase()}`}>
                    {job.status || 'OPEN'}
                  </span>
                  {isOpen && (
                    <>
                      <Link
                        to={`/business/jobs/${job.id}/candidates`}
                        className="btn btn-sm btn-outline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Candidates
                      </Link>
                      <Link
                        to={`/business/jobs/${job.id}/interests`}
                        className="btn btn-sm btn-secondary"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Interests
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <span>💰 {job.salary_min && job.salary_max ? `$${job.salary_min} - $${job.salary_max}/hr` : 'N/A'}</span>
                <span>📅 {formatDate(job.start_time)}</span>
                <span>⏱ Until {formatDate(job.end_time)}</span>
                {isFilled && job.worker?.id && (
                  <Link
                    to={`/business/jobs/${job.id}/candidates/${job.worker.id}`}
                    onClick={(e) => e.stopPropagation()}
                    style={{ color: 'var(--primary)', textDecoration: 'underline' }}
                  >
                    👤 Worker: {job.worker.first_name} {job.worker.last_name}
                  </Link>
                )}
              </div>
                  </>
                );
              })()}
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

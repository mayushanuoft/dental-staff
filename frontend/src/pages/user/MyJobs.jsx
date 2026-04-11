import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyJobs } from '../../api/users.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

function formatSalary(min, max) {
  if (!min && !max) return 'Not specified';
  if (min && max) return `$${min} - $${max}/hr`;
  if (min) return `From $${min}/hr`;
  return `Up to $${max}/hr`;
}

function JobSection({ title, subtitle, jobs, emptyMessage, onOpenJob, countBadgeClass = 'badge-filled' }) {
  return (
    <section style={{ marginTop: '1.5rem' }}>
      <div className="page-header" style={{ marginBottom: '1rem' }}>
        <div>
          <h2 style={{ marginBottom: '0.25rem' }}>{title}</h2>
          <p className="text-muted text-sm">{subtitle}</p>
        </div>
        <span className={`badge ${countBadgeClass}`} style={{ minWidth: '3rem', justifyContent: 'center' }}>{jobs.length}</span>
      </div>

      {jobs.length === 0 ? (
        <div className="empty-state">
          <p>{emptyMessage}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {jobs.map((job) => (
            <div
              key={job.id}
              className="card"
              style={{ cursor: 'pointer' }}
              onClick={() => onOpenJob(job.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontWeight: 600, color: 'var(--primary)', marginBottom: '0.25rem' }}>
                    {job.position_type?.name || 'Position'}
                  </p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    {job.business?.business_name || 'Unknown Clinic'}
                  </p>
                </div>
                <span
                  className={`badge badge-${(job.status || 'filled').toLowerCase()}`}
                  style={{ minWidth: '7rem', justifyContent: 'center' }}
                >
                  {job.status || 'FILLED'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.875rem', flexWrap: 'wrap', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                <span>{formatSalary(job.salary_min, job.salary_max)}</span>
                <span>Starts: {formatDate(job.start_time)}</span>
                <span>Ends: {formatDate(job.end_time)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function MyJobs() {
  const navigate = useNavigate();
  const [currentJobs, setCurrentJobs] = useState([]);
  const [pastJobs, setPastJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMyJobs = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getMyJobs();
        setCurrentJobs(res.data?.current || []);
        setPastJobs(res.data?.past || []);
      } catch {
        setError('Failed to load your jobs.');
      } finally {
        setLoading(false);
      }
    };

    fetchMyJobs();
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>My Jobs</h1>
          <p className="text-muted" style={{ marginTop: 0 }}>
            View your confirmed work commitments and your past assignment history.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!error && currentJobs.length === 0 && pastJobs.length === 0 ? (
        <div className="empty-state">
          <p>You do not have any confirmed jobs yet.</p>
          <button className="btn btn-primary" onClick={() => navigate('/jobs')}>
            Browse Jobs
          </button>
        </div>
      ) : (
        <>
          <JobSection
            title="Current Commitments"
            subtitle="Confirmed jobs that are upcoming or still in progress."
            jobs={currentJobs}
            countBadgeClass="badge-filled"
            emptyMessage="No current confirmed work commitments."
            onOpenJob={(jobId) => navigate(`/jobs/${jobId}`, { state: { from: '/my-jobs' } })}
          />
          <JobSection
            title="Past Jobs"
            subtitle="Filled, completed, or cancelled jobs from your work history."
            jobs={pastJobs}
            countBadgeClass="badge-completed"
            emptyMessage="No past jobs yet."
            onOpenJob={(jobId) => navigate(`/jobs/${jobId}`, { state: { from: '/my-jobs' } })}
          />
        </>
      )}
    </div>
  );
}

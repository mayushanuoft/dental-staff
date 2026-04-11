import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { getJob, expressInterest } from '../../api/jobs.js';
import { getMyInterests } from '../../api/users.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isInterested, setIsInterested] = useState(false);
  const [interestLoading, setInterestLoading] = useState(false);
  const backTarget = location.state?.from === '/my-jobs' ? '/my-jobs' : '/jobs';
  const backLabel = backTarget === '/my-jobs' ? 'Back to My Jobs' : 'Back to Jobs';

  const fetchJob = async () => {
    try {
      const params = {};
      if (typeof location.state?.lat === 'number' && typeof location.state?.lon === 'number') {
        params.lat = location.state.lat;
        params.lon = location.state.lon;
      }
      const [jobRes, interestsRes] = await Promise.all([
        getJob(id, Object.keys(params).length ? params : undefined),
        getMyInterests(1, 1000),
      ]);
      setJob(jobRes.data);
      const interestedJobs = interestsRes.data?.results || [];
      setIsInterested(interestedJobs.some((item) => item.job?.id === Number(id)));
    } catch (err) {
      setError('Failed to load job details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
  }, [id, location.state]);

  const handleToggleInterest = async () => {
    setInterestLoading(true);
    setError('');
    setSuccess('');
    try {
      const newInterested = !isInterested;
      await expressInterest(id, newInterested);
      setIsInterested(newInterested);
      setSuccess(newInterested ? 'Interest expressed! The clinic may reach out.' : 'Interest withdrawn.');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to update interest.';
      setError(msg);
    } finally {
      setInterestLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error && !job) return (
    <div className="page-content">
      <div className="alert alert-error">{error}</div>
      <Link to={backTarget} className="btn btn-secondary">{backLabel}</Link>
    </div>
  );

  const j = job || {};

  return (
    <div className="page-content">
      <Link to={backTarget} state={location.state} style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        ← {backLabel}
      </Link>

      {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}
      {success && <div className="alert alert-success" style={{ marginTop: '1rem' }}>{success}</div>}

      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
              {j.position_type?.name || 'Job Position'}
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>
              at{' '}
              {j.business?.id ? (
                <Link to={`/businesses/${j.business.id}`}>{j.business.business_name}</Link>
              ) : j.business?.business_name || 'Unknown Clinic'}
            </p>
          </div>
          <span className={`badge badge-${(j.status || 'open').toLowerCase()}`}>
            {j.status || 'OPEN'}
          </span>
        </div>

        <hr className="divider" />

        <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Salary Range</p>
            <p style={{ fontWeight: 600 }}>
              {j.salary_min && j.salary_max
                ? `$${j.salary_min} - $${j.salary_max}/hr`
                : j.salary_min ? `From $${j.salary_min}/hr`
                : j.salary_max ? `Up to $${j.salary_max}/hr`
                : 'Not specified'}
            </p>
          </div>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Position Type</p>
            <p>{j.position_type?.name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Start Time</p>
            <p>{formatDate(j.start_time)}</p>
          </div>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>End Time</p>
            <p>{formatDate(j.end_time)}</p>
          </div>
          {j.distance !== undefined && (
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Distance</p>
              <p>{typeof j.distance === 'number' ? `${j.distance.toFixed(1)} km` : j.distance}</p>
            </div>
          )}
          {j.eta !== undefined && (
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>ETA</p>
              <p>{j.eta} min</p>
            </div>
          )}
        </div>

        {j.status === 'open' && (
          <button
            className={`btn btn-lg ${isInterested ? 'btn-secondary' : 'btn-primary'}`}
            onClick={handleToggleInterest}
            disabled={interestLoading}
          >
            {interestLoading
              ? 'Updating...'
              : isInterested
              ? 'Withdraw Interest'
              : 'Express Interest'}
          </button>
        )}

        {isInterested && (
          <p className="text-sm text-muted" style={{ marginTop: '0.5rem' }}>
            You've expressed interest in this job. The clinic will reach out if they want to proceed.
          </p>
        )}
      </div>

      {j.business && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>About the Clinic</h3>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            {j.business.avatar ? (
              <img src={`http://localhost:3000${j.business.avatar}`} alt={j.business.business_name} style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>🏥</div>
            )}
            <div>
              <p style={{ fontWeight: 600 }}>{j.business.business_name}</p>
              <Link to={`/businesses/${j.business.id}`} className="btn btn-outline btn-sm" style={{ marginTop: '0.5rem' }}>
                View Clinic Profile
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

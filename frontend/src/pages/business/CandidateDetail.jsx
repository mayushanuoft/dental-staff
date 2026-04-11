import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getCandidate, inviteCandidate } from '../../api/jobs.js';
import { startNegotiation } from '../../api/negotiations.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

const BACKEND = 'http://localhost:3000';

export default function CandidateDetail() {
  const { id: jobId, userId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [negotiationLoading, setNegotiationLoading] = useState(false);
  const [isInvited, setIsInvited] = useState(false);
  const [interestId, setInterestId] = useState(null);

  const fetchCandidate = async () => {
    try {
      const res = await getCandidate(jobId, userId);
      setData(res.data);
      setInterestId(res.data.interest_id ?? null);
    } catch {
      setError('Failed to load candidate.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidate();
  }, [jobId, userId]);

  const handleInvite = async (interested) => {
    setInviteLoading(true);
    setError('');
    try {
      await inviteCandidate(jobId, userId, interested);
      setIsInvited(interested);
      setSuccess(interested ? 'Candidate invited!' : 'Invitation withdrawn.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to update invitation.');
    } finally {
      setInviteLoading(false);
    }
  };

  const handleStartNegotiation = async () => {
    if (!interestId) {
      setError('No mutual interest found. Both parties must express interest before negotiating.');
      return;
    }
    setNegotiationLoading(true);
    setError('');
    try {
      await startNegotiation(interestId);
      navigate('/negotiation');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to start negotiation.');
      setNegotiationLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!data && error) return (
    <div className="page-content">
      <div className="alert alert-error">{error}</div>
      <Link to={`/business/jobs/${jobId}/candidates`} className="btn btn-secondary">Back</Link>
    </div>
  );

  const u = data?.user || {};
  const qual = u.qualification;
  const normalizedJobStatus = (data?.job?.status || '').toLowerCase();
  const canTakeActions = normalizedJobStatus === 'open' && !data?.is_current_worker;
  const avatarUrl = u.avatar ? `${BACKEND}${u.avatar}` : null;
  const resumeUrl = u.resume ? `${BACKEND}${u.resume}` : null;
  const docUrl = qual?.document ? `${BACKEND}${qual.document}` : null;

  return (
    <div className="page-content">
      <Link to={`/business/jobs/${jobId}/candidates`} style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        ← Back to Candidates
      </Link>

      {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}
      {success && <div className="alert alert-success" style={{ marginTop: '1rem' }}>{success}</div>}

      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
              👤
            </div>
          )}
          <div>
            <h2>{u.first_name} {u.last_name}</h2>
            {u.email && <p style={{ color: 'var(--text-muted)' }}>{u.email}</p>}
          </div>
        </div>

        <hr className="divider" />

        <div className="grid-2">
          {u.phone_number && (
            <div>
              <p className="text-muted text-sm">Phone</p>
              <p>{u.phone_number}</p>
            </div>
          )}
        </div>

        {u.biography && (
          <>
            <hr className="divider" />
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.5rem' }}>Biography</p>
              <p>{u.biography}</p>
            </div>
          </>
        )}

        {resumeUrl && (
          <>
            <hr className="divider" />
            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              View Resume
            </a>
          </>
        )}

        {qual && (
          <>
            <hr className="divider" />
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.5rem' }}>Qualification</p>
              <span className="badge badge-approved">Approved</span>
              {qual.note && (
                <div style={{ marginTop: '0.5rem' }}>
                  <p className="text-sm text-muted">Candidate Note</p>
                  <p>{qual.note}</p>
                </div>
              )}
              {docUrl && (
                <a href={docUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm" style={{ marginTop: '0.5rem', display: 'inline-block' }}>
                  View Qualification Document
                </a>
              )}
            </div>
          </>
        )}

        <hr className="divider" />

        {canTakeActions ? (
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {isInvited ? (
              <button className="btn btn-secondary" onClick={() => handleInvite(false)} disabled={inviteLoading}>
                {inviteLoading ? 'Updating...' : 'Withdraw Invitation'}
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => handleInvite(true)} disabled={inviteLoading}>
                {inviteLoading ? 'Inviting...' : 'Send Invitation'}
              </button>
            )}
            <button
              className="btn btn-success"
              onClick={handleStartNegotiation}
              disabled={negotiationLoading}
            >
              {negotiationLoading ? 'Starting...' : 'Start Negotiation'}
            </button>
          </div>
        ) : (
          <p className="text-muted text-sm">
            This candidate is currently assigned to the job. Invitations and negotiations are not available.
          </p>
        )}
      </div>
    </div>
  );
}

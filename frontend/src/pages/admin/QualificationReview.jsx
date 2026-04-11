import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getQualification, reviewQualification } from '../../api/qualifications.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

export default function QualificationReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [qualification, setQualification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [success, setSuccess] = useState('');
  const canReview = qualification && ['submitted', 'revised'].includes(qualification.status);

  const getStatusBadge = (status) => {
    const map = { submitted: 'pending', revised: 'pending', approved: 'approved', rejected: 'rejected' };
    return map[status] || 'pending';
  };

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getQualification(id);
        setQualification(res.data);
        setNote(res.data.note || '');
      } catch {
        setError('Failed to load qualification.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  const handleReview = async (status) => {
    setReviewing(true);
    setError('');
    try {
      await reviewQualification(id, { status, note });
      setSuccess(`Qualification ${status === 'approved' ? 'approved' : 'rejected'} successfully.`);
      setTimeout(() => navigate('/admin/qualifications'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to review qualification.');
      setReviewing(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!qualification && error) return (
    <div className="page-content">
      <div className="alert alert-error">{error}</div>
      <Link to="/admin/qualifications" className="btn btn-secondary">Back</Link>
    </div>
  );

  const q = qualification || {};
  const u = q.user || {};
  const docUrl = q.document ? `http://localhost:3000${q.document}` : null;

  return (
    <div className="page-content">
      <Link to="/admin/qualifications" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        ← Back to Qualifications
      </Link>

      {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}
      {success && <div className="alert alert-success" style={{ marginTop: '1rem' }}>{success}</div>}

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Qualification Review</h2>

        <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
          <div>
            <p className="text-muted text-sm">Applicant</p>
            <p style={{ fontWeight: 500 }}>{u.first_name} {u.last_name}</p>
            <p className="text-muted text-sm">{u.email}</p>
          </div>
          <div>
            <p className="text-muted text-sm">Position Type</p>
            <p style={{ fontWeight: 500 }}>{q.position_type?.name || `Type #${q.position_type_id}`}</p>
          </div>
          <div>
            <p className="text-muted text-sm">Current Status</p>
            <span className={`badge badge-${getStatusBadge(q.status)}`}>
              {q.status}
            </span>
          </div>
          <div>
            <p className="text-muted text-sm">Submitted</p>
            <p>{q.createdAt ? new Date(q.createdAt).toLocaleString() : 'N/A'}</p>
          </div>
        </div>

        {q.note && (
          <div style={{ background: 'var(--bg)', padding: '1rem', borderRadius: 'var(--radius)', marginBottom: '1.5rem' }}>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Applicant Note</p>
            <p>{q.note}</p>
          </div>
        )}

        {docUrl && (
          <div style={{ marginBottom: '1.5rem' }}>
            <p className="text-muted text-sm" style={{ marginBottom: '0.5rem' }}>Submitted Document</p>
            <a href={docUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              View Document
            </a>
          </div>
        )}

        {canReview && (
          <>
            <hr className="divider" />
            <div className="form-group">
              <label>Admin Note (optional)</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note for the applicant..."
                rows={3}
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                className="btn btn-success"
                onClick={() => handleReview('approved')}
                disabled={reviewing}
              >
                {reviewing ? 'Processing...' : 'Approve'}
              </button>
              <button
                className="btn btn-danger"
                onClick={() => handleReview('rejected')}
                disabled={reviewing}
              >
                {reviewing ? 'Processing...' : 'Reject'}
              </button>
            </div>
          </>
        )}

        {!canReview && q.note && (
          <div style={{ marginTop: '1rem' }}>
            <p className="text-muted text-sm">Admin Note</p>
            <p>{q.note}</p>
          </div>
        )}
      </div>
    </div>
  );
}

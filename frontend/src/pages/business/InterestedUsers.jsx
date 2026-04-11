import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getJobInterests, inviteCandidate } from '../../api/jobs.js';
import { startNegotiation } from '../../api/negotiations.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

export default function InterestedUsers() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState(null);
  const limit = 10;

  const fetchInterests = async (pg = 1) => {
    setLoading(true);
    try {
      const res = await getJobInterests(id, { page: pg, limit });
      const data = res.data;
      setUsers(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load interested users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterests(page);
  }, [page]);

  const handleInvite = async (userId) => {
    setActionLoading(`invite-${userId}`);
    setError('');
    try {
      await inviteCandidate(id, userId, true);
      setUsers((prev) =>
        prev.map((item) =>
          item.user.id === userId ? { ...item, mutual: true } : item
        )
      );
      setSuccess('Invitation sent!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to invite user.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleWithdraw = async (userId) => {
    setActionLoading(`withdraw-${userId}`);
    setError('');
    try {
      await inviteCandidate(id, userId, false);
      setUsers((prev) =>
        prev.map((item) =>
          item.user.id === userId ? { ...item, mutual: false } : item
        )
      );
      setSuccess('Invitation withdrawn.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to withdraw invitation.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartNegotiation = async (userId, interestId) => {
    setActionLoading(`neg-${userId}`);
    setError('');
    try {
      await startNegotiation(interestId);
      navigate('/negotiation');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to start negotiation.');
      setActionLoading(null);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <Link to={`/business/jobs/${id}`} style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            ← Back to Job
          </Link>
          <h1 style={{ marginTop: '0.5rem' }}>Interested Users</h1>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : users.length === 0 ? (
        <div className="empty-state">
          <p>No users have expressed interest in this job yet.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Mutual Interest</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const u = item.user;
                  return (
                    <tr key={item.interest_id}>
                      <td>{u.first_name} {u.last_name}</td>
                      <td>
                        <span className={`badge badge-${item.mutual ? 'approved' : 'pending'}`}>
                          {item.mutual ? 'Mutual' : 'Candidate Only'}
                        </span>
                      </td>
                      <td style={{ display: 'flex', gap: '0.5rem' }}>
                        <Link to={`/business/jobs/${id}/candidates/${u.id}`} className="btn btn-sm btn-outline">
                          View
                        </Link>
                        {item.mutual ? (
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => handleWithdraw(u.id)}
                            disabled={actionLoading === `withdraw-${u.id}`}
                          >
                            {actionLoading === `withdraw-${u.id}` ? '...' : 'Withdraw'}
                          </button>
                        ) : (
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => handleInvite(u.id)}
                            disabled={actionLoading === `invite-${u.id}`}
                          >
                            {actionLoading === `invite-${u.id}` ? '...' : 'Invite'}
                          </button>
                        )}
                        {item.mutual && (
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleStartNegotiation(u.id, item.interest_id)}
                            disabled={actionLoading === `neg-${u.id}`}
                          >
                            {actionLoading === `neg-${u.id}` ? '...' : 'Negotiate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

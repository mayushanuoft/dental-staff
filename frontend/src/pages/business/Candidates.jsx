import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getCandidates } from '../../api/jobs.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

export default function Candidates() {
  const { id } = useParams();
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const fetchCandidates = async (pg = 1) => {
    setLoading(true);
    try {
      const res = await getCandidates(id, { page: pg, limit });
      const data = res.data;
      setCandidates(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load candidates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates(page);
  }, [page]);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <Link to={`/business/jobs/${id}`} style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            ← Back to Job
          </Link>
          <h1 style={{ marginTop: '0.5rem' }}>Candidates</h1>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : candidates.length === 0 ? (
        <div className="empty-state">
          <p>No candidates yet for this job.</p>
          <p style={{ fontSize: '0.875rem' }}>Candidates appear when users who are qualified and available express interest.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Invited</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((candidate) => (
                  <tr key={candidate.id}>
                    <td>{candidate.first_name} {candidate.last_name}</td>
                    <td>
                      <span className={`badge badge-${candidate.invited ? 'approved' : 'pending'}`}>
                        {candidate.invited ? 'Invited' : 'Not Invited'}
                      </span>
                    </td>
                    <td>
                      <Link to={`/business/jobs/${id}/candidates/${candidate.id}`} className="btn btn-sm btn-outline">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

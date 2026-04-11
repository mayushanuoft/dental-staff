import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { editJob, deleteJob } from '../../api/businesses.js';
import { getJob, reportNoShow } from '../../api/jobs.js';
import { listPositionTypes } from '../../api/positions.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

function toDatetimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function BusinessJobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [positionTypes, setPositionTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [noShowLoading, setNoShowLoading] = useState(false);

  const fetchData = async () => {
    try {
      const [jobRes, ptRes] = await Promise.all([
        getJob(id),
        listPositionTypes({ limit: 100 }),
      ]);
      setJob(jobRes.data);
      setPositionTypes(ptRes.data.results || []);
    } catch {
      setError('Failed to load job.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const startEdit = () => {
    const j = job;
    setForm({
      position_type_id: j.position_type?.id || '',
      salary_min: j.salary_min || '',
      salary_max: j.salary_max || '',
      start_time: toDatetimeLocal(j.start_time),
      end_time: toDatetimeLocal(j.end_time),
    });
    setEditing(true);
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {};
      if (form.position_type_id) payload.position_type_id = parseInt(form.position_type_id);
      if (form.salary_min) payload.salary_min = parseFloat(form.salary_min);
      if (form.salary_max) payload.salary_max = parseFloat(form.salary_max);
      if (form.start_time) payload.start_time = new Date(form.start_time).toISOString();
      if (form.end_time) payload.end_time = new Date(form.end_time).toISOString();
      await editJob(id, payload);
      setSuccess('Job updated!');
      setEditing(false);
      await fetchData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to update job.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this job? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await deleteJob(id);
      navigate('/business/jobs');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete job.');
      setDeleting(false);
    }
  };

  const handleNoShow = async () => {
    if (!window.confirm('Report a no-show for this job?')) return;
    setNoShowLoading(true);
    try {
      await reportNoShow(id);
      setSuccess('No-show reported.');
      await fetchData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to report no-show.');
    } finally {
      setNoShowLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!job && error) return (
    <div className="page-content">
      <div className="alert alert-error">{error}</div>
      <Link to="/business/jobs" className="btn btn-secondary">Back to Jobs</Link>
    </div>
  );

  const j = job || {};
  const normalizedStatus = (j.status || 'open').toLowerCase();
  const isOpen = normalizedStatus === 'open';
  const isFilled = normalizedStatus === 'filled';

  return (
    <div className="page-content">
      <Link to="/business/jobs" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        ← Back to Jobs
      </Link>

      {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}
      {success && <div className="alert alert-success" style={{ marginTop: '1rem' }}>{success}</div>}

      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
              {j.position_type?.name || 'Job'}
            </h1>
            <span className={`badge badge-${(j.status || 'open').toLowerCase()}`}>
              {j.status || 'OPEN'}
            </span>
          </div>
          {!editing && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {isOpen && (
                <button className="btn btn-outline btn-sm" onClick={startEdit}>Edit</button>
              )}
              {isOpen && (
                <>
                  <Link to={`/business/jobs/${id}/candidates`} className="btn btn-secondary btn-sm">Candidates</Link>
                  <Link to={`/business/jobs/${id}/interests`} className="btn btn-secondary btn-sm">Interests</Link>
                </>
              )}
              {isFilled && (
                <button className="btn btn-warning btn-sm" onClick={handleNoShow} disabled={noShowLoading}
                  style={{ background: 'var(--warning)', color: 'white' }}>
                  {noShowLoading ? '...' : 'Report No-Show'}
                </button>
              )}
              {(isOpen || normalizedStatus === 'expired') && (
                <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting}>
                  {deleting ? 'Deleting...' : 'Delete Job'}
                </button>
              )}
            </div>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label>Position Type</label>
              <select value={form.position_type_id} onChange={(e) => setForm((f) => ({ ...f, position_type_id: e.target.value }))}>
                <option value="">Keep current</option>
                {positionTypes.filter((pt) => !pt.hidden).map((pt) => (
                  <option key={pt.id} value={pt.id}>{pt.name}</option>
                ))}
              </select>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Salary Min ($/hr)</label>
                <input type="number" step="0.01" value={form.salary_min}
                  onChange={(e) => setForm((f) => ({ ...f, salary_min: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Salary Max ($/hr)</label>
                <input type="number" step="0.01" value={form.salary_max}
                  onChange={(e) => setForm((f) => ({ ...f, salary_max: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label>Start Time</label>
              <input type="datetime-local" value={form.start_time}
                onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>End Time</label>
              <input type="datetime-local" value={form.end_time}
                onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="grid-2">
            <div>
              <p className="text-muted text-sm">Salary Range</p>
              <p style={{ fontWeight: 600 }}>
                {j.salary_min && j.salary_max ? `$${j.salary_min} - $${j.salary_max}/hr` : 'Not specified'}
              </p>
            </div>
            <div>
              <p className="text-muted text-sm">Position Type</p>
              <p>{j.position_type?.name || 'N/A'}</p>
            </div>
            <div>
              <p className="text-muted text-sm">Start Time</p>
              <p>{formatDate(j.start_time)}</p>
            </div>
            <div>
              <p className="text-muted text-sm">End Time</p>
              <p>{formatDate(j.end_time)}</p>
            </div>
            {j.worker && (
              <div>
                <p className="text-muted text-sm">Worker</p>
                {isFilled ? (
                  <Link to={`/business/jobs/${id}/candidates/${j.worker.id}`}>
                    {j.worker.first_name} {j.worker.last_name}
                  </Link>
                ) : (
                  <p>{j.worker.first_name} {j.worker.last_name}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

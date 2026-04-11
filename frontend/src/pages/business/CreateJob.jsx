import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createJob } from '../../api/businesses.js';
import { listPositionTypes } from '../../api/positions.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

// Format a Date to "YYYY-MM-DDTHH:mm" for datetime-local inputs
function toDatetimeLocal(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function CreateJob() {
  const navigate = useNavigate();

  const NEGOTIATION_WINDOW_MS = 600 * 1000;   // 10 minutes (must match backend)
  const JOB_START_WINDOW_MS   = 168 * 60 * 60 * 1000; // 168 hours (must match backend)

  const now = new Date();
  const minStart = toDatetimeLocal(new Date(now.getTime() + NEGOTIATION_WINDOW_MS + 60 * 1000)); // +1 min buffer
  const maxStart = toDatetimeLocal(new Date(now.getTime() + JOB_START_WINDOW_MS));

  const [form, setForm] = useState({
    position_type_id: '',
    salary_min: '',
    salary_max: '',
    start_time: '',
    end_time: '',
  });
  const [positionTypes, setPositionTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await listPositionTypes({ limit: 100 });
        setPositionTypes(res.data.results || []);
      } catch {
        setError('Failed to load position types.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.position_type_id) {
      setError('Please select a position type.');
      return;
    }
    if (!form.start_time || !form.end_time) {
      setError('Start time and end time are required.');
      return;
    }
    const startDate = new Date(form.start_time);
    const endDate = new Date(form.end_time);
    const nowCheck = new Date();
    if (startDate - nowCheck < NEGOTIATION_WINDOW_MS) {
      setError('Start time must be at least 10 minutes from now.');
      return;
    }
    if (startDate - nowCheck > JOB_START_WINDOW_MS) {
      setError('Start time must be within 7 days from now.');
      return;
    }
    if (endDate <= startDate) {
      setError('End time must be after start time.');
      return;
    }
    if (!form.salary_min || !form.salary_max) {
      setError('Salary min and max are required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        position_type_id: parseInt(form.position_type_id),
        salary_min: parseFloat(form.salary_min),
        salary_max: parseFloat(form.salary_max),
        start_time: new Date(form.start_time).toISOString(),
        end_time: new Date(form.end_time).toISOString(),
      };
      await createJob(payload);
      navigate('/business/jobs');
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to create job.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Post a New Job</h1>
        <Link to="/business/jobs" className="btn btn-secondary">Cancel</Link>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Position Type *</label>
            <select name="position_type_id" value={form.position_type_id} onChange={handleChange} required>
              <option value="">Select a position type...</option>
              {positionTypes.filter((pt) => !pt.hidden).map((pt) => (
                <option key={pt.id} value={pt.id}>{pt.name}</option>
              ))}
            </select>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label>Salary Min ($/hr) *</label>
              <input
                name="salary_min"
                type="number"
                min="0"
                step="0.01"
                value={form.salary_min}
                onChange={handleChange}
                placeholder="e.g. 25"
                required
              />
            </div>
            <div className="form-group">
              <label>Salary Max ($/hr) *</label>
              <input
                name="salary_max"
                type="number"
                min="0"
                step="0.01"
                value={form.salary_max}
                onChange={handleChange}
                placeholder="e.g. 35"
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label>Start Time * <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>(10 min – 7 days from now)</span></label>
            <input
              name="start_time"
              type="datetime-local"
              value={form.start_time}
              onChange={handleChange}
              min={minStart}
              max={maxStart}
              required
            />
          </div>
          <div className="form-group">
            <label>End Time *</label>
            <input
              name="end_time"
              type="datetime-local"
              value={form.end_time}
              onChange={handleChange}
              min={form.start_time || minStart}
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Job'}
            </button>
            <Link to="/business/jobs" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

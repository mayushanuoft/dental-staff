import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getMyProfile, updateMyProfile } from '../../api/users.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

export default function EditUserProfile() {
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    postal_address: '',
    biography: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getMyProfile();
        const p = res.data;
        setForm({
          first_name: p.first_name || '',
          last_name: p.last_name || '',
          phone_number: p.phone_number || '',
          postal_address: p.postal_address || '',
          biography: p.biography || '',
        });
      } catch {
        setError('Failed to load profile.');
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
    if (!form.first_name || !form.last_name) {
      setError('First name and last name are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await updateMyProfile(form);
      updateUser(res.data);
      setSuccess('Profile updated successfully!');
      setTimeout(() => navigate('/profile'), 1500);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to update profile.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Edit Profile</h1>
        <Link to="/profile" className="btn btn-secondary">Cancel</Link>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label>First Name *</label>
              <input name="first_name" value={form.first_name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input name="last_name" value={form.last_name} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input name="phone_number" type="tel" value={form.phone_number} onChange={handleChange} placeholder="+1 (555) 000-0000" />
          </div>
          <div className="form-group">
            <label>Address</label>
            <input name="postal_address" value={form.postal_address} onChange={handleChange} placeholder="123 Main St, City, Province" />
          </div>
          <div className="form-group">
            <label>Biography</label>
            <textarea
              name="biography"
              value={form.biography}
              onChange={handleChange}
              placeholder="Tell employers about your experience and skills..."
              rows={4}
            />
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <Link to="/profile" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

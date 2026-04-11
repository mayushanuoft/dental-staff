import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getMyBusiness, updateMyBusiness } from '../../api/businesses.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

export default function EditBusinessProfile() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    business_name: '',
    owner_name: '',
    phone_number: '',
    postal_address: '',
    biography: '',
    lat: '',
    lon: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getMyBusiness();
        const b = res.data;
        setForm({
          business_name: b.business_name || '',
          owner_name: b.owner_name || '',
          phone_number: b.phone_number || '',
          postal_address: b.postal_address || '',
          biography: b.biography || '',
          lat: b.location?.lat != null ? String(b.location.lat) : '',
          lon: b.location?.lon != null ? String(b.location.lon) : '',
        });
      } catch {
        setError('Failed to load business profile.');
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
    if (!form.business_name) {
      setError('Business name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        business_name: form.business_name,
        ...(form.owner_name && { owner_name: form.owner_name }),
        ...(form.phone_number && { phone_number: form.phone_number }),
        ...(form.postal_address && { postal_address: form.postal_address }),
        ...(form.biography && { biography: form.biography }),
      };
      if (form.lat && form.lon) {
        payload.location = { lat: parseFloat(form.lat), lon: parseFloat(form.lon) };
      }
      await updateMyBusiness(payload);
      setSuccess('Profile updated!');
      setTimeout(() => navigate('/business/profile'), 1500);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to update profile.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleAutoLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setForm((f) => ({
            ...f,
            lat: pos.coords.latitude.toString(),
            lon: pos.coords.longitude.toString(),
          }));
        },
        () => setError('Could not get your location.')
      );
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Edit Business Profile</h1>
        <Link to="/business/profile" className="btn btn-secondary">Cancel</Link>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Clinic Name *</label>
            <input name="business_name" value={form.business_name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Owner / Contact Name</label>
            <input name="owner_name" value={form.owner_name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input name="phone_number" type="tel" value={form.phone_number} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Address</label>
            <input name="postal_address" value={form.postal_address} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Biography</label>
            <textarea name="biography" value={form.biography} onChange={handleChange} rows={4}
              placeholder="Describe your clinic..." />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label>Latitude</label>
              <input name="lat" type="number" step="any" value={form.lat} onChange={handleChange}
                placeholder="e.g. 43.6532" />
            </div>
            <div className="form-group">
              <label>Longitude</label>
              <input name="lon" type="number" step="any" value={form.lon} onChange={handleChange}
                placeholder="e.g. -79.3832" />
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleAutoLocation} style={{ marginBottom: '1rem' }}>
            📍 Use Current Location
          </button>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <Link to="/business/profile" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { activateOrResetPassword, registerBusiness } from '../api/auth.js';

export default function RegisterBusiness() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    owner: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    latitude: '43.6532',
    longitude: '-79.3832',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name || !form.email || !form.password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await registerBusiness({
        business_name: form.name,
        owner_name: form.owner,
        email: form.email,
        password: form.password,
        phone_number: form.phone,
        postal_address: form.address,
        location: { lat: parseFloat(form.latitude) || 43.6532, lon: parseFloat(form.longitude) || -79.3832 },
      });
      const resetToken = res.data?.resetToken;
      if (!resetToken) {
        throw new Error('Missing activation token.');
      }
      await activateOrResetPassword(resetToken, form.password, form.email);
      setSuccess('Business account created and activated! You can now log in.');
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Registration failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Business Account Created!</h1>
          <div className="alert alert-success">{success}</div>
          <Link to="/login" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: 500 }}>
        <h1>Register Your Clinic</h1>
        <p className="subtitle">Create a business account for your dental clinic</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Clinic Name *</label>
            <input name="name" value={form.name} onChange={handleChange} placeholder="Sunshine Dental Clinic" required />
          </div>
          <div className="form-group">
            <label>Owner / Contact Name</label>
            <input name="owner" value={form.owner} onChange={handleChange} placeholder="Dr. Jane Smith" />
          </div>
          <div className="form-group">
            <label>Email address *</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="clinic@example.com" required />
          </div>
          <div className="form-group">
            <label>Password *</label>
            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Enter a password" required />
          </div>
          <div className="form-group">
            <label>Confirm Password *</label>
            <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} placeholder="Repeat your password" required />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="+1 (555) 000-0000" />
          </div>
          <div className="form-group">
            <label>Address</label>
            <input name="address" value={form.address} onChange={handleChange} placeholder="123 Main St, City, Province" />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label>Latitude</label>
              <input name="latitude" type="number" step="any" value={form.latitude} onChange={handleChange} placeholder="e.g. 43.6532" />
            </div>
            <div className="form-group">
              <label>Longitude</label>
              <input name="longitude" type="number" step="any" value={form.longitude} onChange={handleChange} placeholder="e.g. -79.3832" />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating account...' : 'Create Business Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

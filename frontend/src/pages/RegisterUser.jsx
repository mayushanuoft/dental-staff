import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { activateOrResetPassword, registerUser } from '../api/auth.js';

export default function RegisterUser() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    birthday: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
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
    if (!form.firstName || !form.lastName || !form.email || !form.password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await registerUser({
        first_name: form.firstName,
        last_name: form.lastName,
        ...(form.birthday && { birthday: form.birthday }),
        email: form.email,
        password: form.password,
        ...(form.phone && { phone_number: form.phone }),
        ...(form.address && { postal_address: form.address }),
      });
      const resetToken = res.data?.resetToken;
      if (!resetToken) {
        throw new Error('Missing activation token.');
      }
      await activateOrResetPassword(resetToken, form.password, form.email);
      setSuccess('Account created and activated! You can now log in.');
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
          <h1>Account Created!</h1>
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
        <h1>Join as a Professional</h1>
        <p className="subtitle">Create your dental professional account</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label>First Name *</label>
              <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="Jane" required />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Smith" required />
            </div>
          </div>
          <div className="form-group">
            <label>Email address *</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="jane@example.com" required />
          </div>
          <div className="form-group">
            <label>Birthday</label>
            <input name="birthday" type="date" value={form.birthday} onChange={handleChange} />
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
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

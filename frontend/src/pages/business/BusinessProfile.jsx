import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyBusiness, uploadBusinessAvatar } from '../../api/businesses.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

const BACKEND = 'http://localhost:3000';

export default function BusinessProfile() {
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [avatarLoading, setAvatarLoading] = useState(false);

  const fetchBusiness = async () => {
    try {
      const res = await getMyBusiness();
      setBusiness(res.data);
    } catch {
      setError('Failed to load business profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBusiness();
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarLoading(true);
    setError('');
    try {
      await uploadBusinessAvatar(file);
      await fetchBusiness();
      setSuccess('Avatar updated.');
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Failed to upload avatar.');
    } finally {
      setAvatarLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const b = business || {};
  const avatarUrl = b.avatar ? `${BACKEND}${b.avatar}` : null;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Business Profile</h1>
        <Link to="/business/profile/edit" className="btn btn-primary">Edit Profile</Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="profile-header">
          <div style={{ position: 'relative' }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" style={{ width: 100, height: 100, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 100, height: 100, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem' }}>
                🏥
              </div>
            )}
            <label htmlFor="biz-avatar-upload" style={{
              position: 'absolute', bottom: 0, right: 0,
              background: 'var(--primary)', color: 'white', borderRadius: '50%',
              width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', fontSize: '0.8rem', border: '2px solid white'
            }}>
              {avatarLoading ? '...' : '✏️'}
            </label>
            <input id="biz-avatar-upload" type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h2>{b.business_name}</h2>
              {b.verified !== undefined && (
                <span className={`badge badge-${b.verified ? 'verified' : 'unverified'}`}>
                  {b.verified ? 'Verified' : 'Pending Verification'}
                </span>
              )}
            </div>
            {b.owner_name && <p style={{ color: 'var(--text-muted)' }}>Owner: {b.owner_name}</p>}
          </div>
        </div>

        <hr className="divider" />

        <div className="grid-2">
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Email</p>
            <p>{b.email || <span className="text-muted">Not provided</span>}</p>
          </div>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Phone</p>
            <p>{b.phone_number || <span className="text-muted">Not provided</span>}</p>
          </div>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Address</p>
            <p>{b.postal_address || <span className="text-muted">Not provided</span>}</p>
          </div>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Location Coordinates</p>
            <p>
              {b.location?.lat && b.location?.lon
                ? `${b.location.lat}, ${b.location.lon}`
                : <span className="text-muted">Not set</span>}
            </p>
          </div>
        </div>

        {b.biography && (
          <>
            <hr className="divider" />
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>About</p>
              <p style={{ lineHeight: 1.7 }}>{b.biography}</p>
            </div>
          </>
        )}
      </div>

      <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
        <Link to="/business/jobs" className="btn btn-primary">Manage Jobs</Link>
        <Link to="/business/jobs/create" className="btn btn-outline">Post New Job</Link>
      </div>
    </div>
  );
}

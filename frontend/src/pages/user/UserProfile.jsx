import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getMyProfile, toggleAvailability, uploadAvatar, uploadResume } from '../../api/users.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

const BACKEND = 'http://localhost:3000';

export default function UserProfile() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [availLoading, setAvailLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchProfile = async () => {
    try {
      const res = await getMyProfile();
      setProfile(res.data);
    } catch {
      setError('Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleToggleAvailability = async () => {
    setAvailLoading(true);
    try {
      await toggleAvailability(!profile.available);
      setProfile((p) => ({ ...p, available: !p.available }));
      setSuccessMsg('Availability updated.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError('Failed to update availability.');
    } finally {
      setAvailLoading(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarLoading(true);
    setError('');
    try {
      await uploadAvatar(file);
      await fetchProfile();
      setSuccessMsg('Avatar updated.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError('Failed to upload avatar.');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setResumeLoading(true);
    setError('');
    try {
      await uploadResume(file);
      await fetchProfile();
      setSuccessMsg('Resume uploaded.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setError('Failed to upload resume.');
    } finally {
      setResumeLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const p = profile || {};
  const avatarUrl = p.avatar ? `${BACKEND}${p.avatar}` : null;
  const resumeUrl = p.resume ? `${BACKEND}${p.resume}` : null;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>My Profile</h1>
        <Link to="/profile/edit" className="btn btn-primary">Edit Profile</Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <div className="card">
        <div className="profile-header">
          <div style={{ position: 'relative' }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="avatar" style={{ width: 100, height: 100 }} />
            ) : (
              <div className="avatar" style={{ width: 100, height: 100, fontSize: '2.5rem', background: 'var(--primary-light)' }}>
                👤
              </div>
            )}
            <label htmlFor="avatar-upload" style={{
              position: 'absolute', bottom: 0, right: 0,
              background: 'var(--primary)', color: 'white', borderRadius: '50%',
              width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', fontSize: '0.8rem', border: '2px solid white'
            }}>
              {avatarLoading ? '...' : '✏️'}
            </label>
            <input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
          </div>
          <div style={{ flex: 1 }}>
            <h2>{p.first_name} {p.last_name}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{p.email}</p>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={`badge badge-${p.available ? 'active' : 'expired'}`}>
                {p.available ? 'Available' : 'Unavailable'}
              </span>
              {p.suspended && <span className="badge badge-suspended">Suspended</span>}
              {p.activated !== undefined && !p.activated && <span className="badge badge-pending">Not Activated</span>}
            </div>
            <button
              className={`btn btn-sm mt-1 ${p.available ? 'btn-secondary' : 'btn-success'}`}
              onClick={handleToggleAvailability}
              disabled={availLoading}
              style={{ marginTop: '0.5rem' }}
            >
              {availLoading ? 'Updating...' : p.available ? 'Mark Unavailable' : 'Mark Available'}
            </button>
          </div>
        </div>

        <hr className="divider" />

        <div className="grid-2">
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Phone</p>
            <p>{p.phone_number || <span className="text-muted">Not provided</span>}</p>
          </div>
          <div>
            <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Address</p>
            <p>{p.postal_address || <span className="text-muted">Not provided</span>}</p>
          </div>
        </div>

        {p.biography && (
          <>
            <hr className="divider" />
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Biography</p>
              <p style={{ lineHeight: 1.7 }}>{p.biography}</p>
            </div>
          </>
        )}

        <hr className="divider" />

        <div>
          <h3 style={{ marginBottom: '0.75rem' }}>Resume</h3>
          {resumeUrl ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                View Resume
              </a>
              <label htmlFor="resume-upload" className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                {resumeLoading ? 'Uploading...' : 'Update Resume'}
              </label>
              <input id="resume-upload" type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} style={{ display: 'none' }} />
            </div>
          ) : (
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.5rem' }}>No resume uploaded yet.</p>
              <label htmlFor="resume-upload" className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                {resumeLoading ? 'Uploading...' : 'Upload Resume'}
              </label>
              <input id="resume-upload" type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} style={{ display: 'none' }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

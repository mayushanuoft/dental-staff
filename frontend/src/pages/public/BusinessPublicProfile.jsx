import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getBusiness } from '../../api/businesses.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

export default function BusinessPublicProfile() {
  const { id } = useParams();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getBusiness(id);
        setBusiness(res.data);
      } catch (err) {
        setError('Business not found or failed to load.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (error) return (
    <div className="page-content">
      <div className="alert alert-error">{error}</div>
      <Link to="/businesses" className="btn btn-secondary">Back to Businesses</Link>
    </div>
  );

  return (
    <div className="page-content">
      <Link to="/businesses" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        ← Back to Businesses
      </Link>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="profile-header">
          {business.avatar ? (
            <img src={`http://localhost:3000${business.avatar}`} alt={business.business_name} className="avatar" />
          ) : (
            <div className="avatar" style={{ background: 'var(--primary-light)', fontSize: '2rem' }}>🏥</div>
          )}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.5rem' }}>{business.business_name}</h1>
              {business.verified !== undefined && (
                <span className={`badge badge-${business.verified ? 'verified' : 'unverified'}`}>
                  {business.verified ? 'Verified' : 'Unverified'}
                </span>
              )}
            </div>
            {business.owner_name && (
              <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>Owner: {business.owner_name}</p>
            )}
          </div>
        </div>

        <hr className="divider" />

        <div className="grid-2">
          {business.email && (
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Email</p>
              <p>{business.email}</p>
            </div>
          )}
          {business.phone_number && (
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Phone</p>
              <p>{business.phone_number}</p>
            </div>
          )}
          {business.postal_address && (
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Address</p>
              <p>{business.postal_address}</p>
            </div>
          )}
          {(business.location?.lat && business.location?.lon) && (
            <div>
              <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>Location</p>
              <p>{Number(business.location.lat).toFixed(4)}, {Number(business.location.lon).toFixed(4)}</p>
            </div>
          )}
        </div>

        {business.biography && (
          <>
            <hr className="divider" />
            <div>
              <h3 style={{ marginBottom: '0.5rem' }}>About</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>{business.biography}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

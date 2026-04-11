import { useState, useEffect } from 'react';
import { listPositionTypes } from '../../api/positions.js';
import { createQualification, uploadQualificationDocument, listMyQualifications, reviewQualification } from '../../api/qualifications.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

const BACKEND = 'http://localhost:3000';

export default function Qualifications() {
  const [positionTypes, setPositionTypes] = useState([]);
  const [myQualifications, setMyQualifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ position_type_id: '', note: '' });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [reviseId, setReviseId] = useState(null);
  const [reviseNote, setReviseNote] = useState('');

  const fetchData = async () => {
    try {
      const [ptRes, qualRes] = await Promise.all([
        listPositionTypes({ limit: 100 }),
        listMyQualifications(),
      ]);
      setPositionTypes(ptRes.data.results || []);
      setMyQualifications(Array.isArray(qualRes.data) ? qualRes.data : (qualRes.data.results || []));
    } catch {
      setError('Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getQualForPosition = (positionTypeId) => {
    return myQualifications.find(
      (q) => q.position_type?.id === positionTypeId || q.position_type_id === positionTypeId
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.position_type_id) {
      setError('Please select a position type.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await createQualification({ position_type_id: parseInt(form.position_type_id), note: form.note });
      setSuccess('Qualification request submitted successfully!');
      setShowForm(false);
      setForm({ position_type_id: '', note: '' });
      setTimeout(() => setSuccess(''), 4000);
      await fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to submit qualification.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitQual = async (qualId) => {
    setError('');
    try {
      await reviewQualification(qualId, { status: 'submitted' });
      setSuccess('Qualification submitted for review!');
      setTimeout(() => setSuccess(''), 3000);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit qualification.');
    }
  };

  const handleRevise = async (qualId) => {
    setError('');
    try {
      await reviewQualification(qualId, { status: 'revised', note: reviseNote });
      setSuccess('Qualification revised and resubmitted!');
      setReviseId(null);
      setReviseNote('');
      setTimeout(() => setSuccess(''), 3000);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to revise qualification.');
    }
  };

  const handleDocumentUpload = async (qualId, file) => {
    setUploadingId(qualId);
    setError('');
    try {
      await uploadQualificationDocument(qualId, file);
      setSuccess('Document uploaded successfully!');
      setTimeout(() => setSuccess(''), 5000);
      await fetchData();
    } catch {
      setError('Failed to upload document.');
    } finally {
      setUploadingId(null);
    }
  };

  const getStatusBadge = (status) => {
    const map = { submitted: 'pending', approved: 'approved', rejected: 'rejected', revised: 'pending', created: 'pending' };
    return map[(status || '').toLowerCase()] || 'pending';
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Qualifications</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Request Qualification'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem', maxWidth: 500 }}>
          <h3 style={{ marginBottom: '1rem' }}>New Qualification Request</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Position Type *</label>
              <select
                value={form.position_type_id}
                onChange={(e) => setForm((f) => ({ ...f, position_type_id: e.target.value }))}
                required
              >
                <option value="">Select a position type...</option>
                {positionTypes
                  .filter((pt) => !pt.hidden && !getQualForPosition(pt.id))
                  .map((pt) => (
                    <option key={pt.id} value={pt.id}>{pt.name}</option>
                  ))}
              </select>
            </div>
            <div className="form-group">
              <label>Note</label>
              <textarea
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Add any relevant notes about your qualification..."
                rows={3}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {positionTypes.filter((pt) => !pt.hidden).map((pt) => {
          const qual = getQualForPosition(pt.id);
          const docUrl = qual?.document ? `${BACKEND}${qual.document}` : null;
          const status = (qual?.status || '').toLowerCase();
          return (
            <div key={pt.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h3 style={{ marginBottom: '0.25rem' }}>{pt.name}</h3>
                  {pt.description && <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{pt.description}</p>}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {qual ? (
                    <span className={`badge badge-${getStatusBadge(qual.status)}`}>
                      {qual.status?.toUpperCase()}
                    </span>
                  ) : (
                    <span className="badge" style={{ background: 'var(--border)', color: 'var(--text-muted)' }}>No Qualification</span>
                  )}
                </div>
              </div>

              {qual && (
                <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                  {qual.note && (
                    <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                      <strong>Note:</strong> {qual.note}
                    </p>
                  )}
                  {qual.admin_note && (
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                      <strong>Admin note:</strong> {qual.admin_note}
                    </p>
                  )}

                  {reviseId === qual.id && (
                    <div style={{ marginBottom: '0.75rem' }}>
                      <textarea
                        value={reviseNote}
                        onChange={(e) => setReviseNote(e.target.value)}
                        placeholder="Update your note for revision..."
                        rows={3}
                        style={{ width: '100%', marginBottom: '0.5rem' }}
                      />
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-primary btn-sm" onClick={() => handleRevise(qual.id)}>
                          Submit Revision
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => { setReviseId(null); setReviseNote(''); }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {status === 'created' && (
                      <button className="btn btn-primary btn-sm" onClick={() => handleSubmitQual(qual.id)}>
                        Submit for Review
                      </button>
                    )}
                    {(status === 'approved' || status === 'rejected') && reviseId !== qual.id && (
                      <button className="btn btn-secondary btn-sm" onClick={() => { setReviseId(qual.id); setReviseNote(qual.note || ''); }}>
                        Revise & Resubmit
                      </button>
                    )}
                    {docUrl && (
                      <a href={docUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                        View Document
                      </a>
                    )}
                    {['submitted', 'revised', 'created'].includes(status) && (
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        {uploadingId === qual.id ? 'Uploading...' : docUrl ? 'Update Document' : 'Upload Document'}
                        <input
                          type="file"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) handleDocumentUpload(qual.id, file);
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {positionTypes.filter((pt) => !pt.hidden).length === 0 && (
          <div className="empty-state">
            <p>No position types available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { listPositionTypes, createPositionType, updatePositionType, deletePositionType } from '../../api/positions.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';

export default function AdminPositionTypes() {
  const [positionTypes, setPositionTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const limit = 15;

  const fetchPositionTypes = async (pg = 1) => {
    setLoading(true);
    try {
      const res = await listPositionTypes({ page: pg, limit, hidden: undefined });
      const data = res.data;
      setPositionTypes(data.results || []);
      setTotalPages(Math.ceil((data.count || 0) / limit) || 1);
    } catch {
      setError('Failed to load position types.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPositionTypes(page);
  }, [page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.name) {
      setError('Name is required.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      await createPositionType({ name: createForm.name, description: createForm.description });
      setSuccess('Position type created!');
      setCreateForm({ name: '', description: '' });
      setShowCreate(false);
      await fetchPositionTypes(page);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create position type.');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (pt) => {
    setEditingId(pt.id);
    setEditForm({ name: pt.name, description: pt.description || '', hidden: pt.hidden || false });
    setError('');
  };

  const handleSave = async (id) => {
    setSaving(true);
    setError('');
    try {
      await updatePositionType(id, editForm);
      setSuccess('Position type updated!');
      setEditingId(null);
      await fetchPositionTypes(page);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update position type.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this position type?')) return;
    setDeletingId(id);
    setError('');
    try {
      await deletePositionType(id);
      setSuccess('Position type deleted.');
      await fetchPositionTypes(page);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      const status = err.response?.status;
      const apiError = err.response?.data?.error || err.response?.data?.message || '';
      const normalized = String(apiError).toLowerCase();

      if (status === 409 || normalized.includes('qualified users')) {
        setError('Cannot delete this position type because users are currently qualified for it.');
      } else {
        setError(apiError || 'Failed to delete position type.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Position Types</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          {showCreate ? 'Cancel' : '+ New Position Type'}
        </button>
      </div>

      {showCreate && (
        <div className="card" style={{ marginBottom: '1.5rem', maxWidth: 500 }}>
          <h3 style={{ marginBottom: '1rem' }}>Create Position Type</h3>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Name *</label>
              <input
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Dental Hygienist"
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={createForm.description}
                onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Describe the position..."
                rows={3}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </form>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : positionTypes.length === 0 ? (
        <div className="empty-state"><p>No position types found.</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {positionTypes.map((pt) => (
            <div key={pt.id} className="card">
              {editingId === pt.id ? (
                <div>
                  <div className="form-group">
                    <label>Name</label>
                    <input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} rows={2} />
                  </div>
                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={editForm.hidden}
                        onChange={(e) => setEditForm((f) => ({ ...f, hidden: e.target.checked }))}
                        style={{ width: 'auto' }}
                      />
                      Hidden (won't show to users)
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => handleSave(pt.id)} disabled={saving}>
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <p style={{ fontWeight: 600 }}>{pt.name}</p>
                      {pt.hidden && <span className="badge" style={{ background: 'var(--border)', color: 'var(--text-muted)' }}>Hidden</span>}
                    </div>
                    {pt.description && <p className="text-muted text-sm">{pt.description}</p>}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-sm btn-outline" onClick={() => startEdit(pt)}>Edit</button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(pt.id)}
                      disabled={deletingId === pt.id}
                    >
                      {deletingId === pt.id ? '...' : 'Delete'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

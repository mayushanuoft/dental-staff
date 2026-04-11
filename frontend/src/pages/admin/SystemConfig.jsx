import { useState } from 'react';
import { updateResetCooldown, updateNegotiationWindow, updateJobStartWindow, updateAvailabilityTimeout } from '../../api/admin.js';

export default function SystemConfig() {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [configs, setConfigs] = useState({
    resetCooldown: '',
    negotiationWindow: '',
    jobStartWindow: '',
    availabilityTimeout: '',
  });

  const [saving, setSaving] = useState({
    resetCooldown: false,
    negotiationWindow: false,
    jobStartWindow: false,
    availabilityTimeout: false,
  });

  const handleChange = (key, val) => {
    setConfigs((c) => ({ ...c, [key]: val }));
  };

  const handleSave = async (key) => {
    const val = configs[key];
    if (!val || isNaN(Number(val))) {
      setError('Please enter a valid number.');
      return;
    }
    setSaving((s) => ({ ...s, [key]: true }));
    setError('');
    try {
      if (key === 'resetCooldown') await updateResetCooldown(Number(val));
      else if (key === 'negotiationWindow') await updateNegotiationWindow(Number(val));
      else if (key === 'jobStartWindow') await updateJobStartWindow(Number(val));
      else if (key === 'availabilityTimeout') await updateAvailabilityTimeout(Number(val));
      setSuccess('Setting updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update setting.');
    } finally {
      setSaving((s) => ({ ...s, [key]: false }));
    }
  };

  const settings = [
    {
      key: 'resetCooldown',
      label: 'Password Reset Cooldown',
      description: 'Minimum time (in minutes) between password reset requests.',
      placeholder: 'e.g. 60',
    },
    {
      key: 'negotiationWindow',
      label: 'Negotiation Window',
      description: 'Time (in minutes) users have to respond in a negotiation.',
      placeholder: 'e.g. 30',
    },
    {
      key: 'jobStartWindow',
      label: 'Job Start Window',
      description: 'How many minutes before job start that negotiations can begin.',
      placeholder: 'e.g. 1440',
    },
    {
      key: 'availabilityTimeout',
      label: 'Availability Timeout',
      description: 'Time (in hours) after which user availability automatically resets.',
      placeholder: 'e.g. 24',
    },
  ];

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>System Configuration</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="system-config-grid">
        {settings.map(({ key, label, description, placeholder }) => (
          <div key={key} className="card system-config-card">
            <h3 style={{ marginBottom: '0.25rem' }}>{label}</h3>
            <p className="text-muted text-sm" style={{ marginBottom: '0.75rem' }}>{description}</p>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
              <div className="form-group" style={{ margin: 0, flex: 1 }}>
                <input
                  type="number"
                  value={configs[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  placeholder={placeholder}
                  min="0"
                />
              </div>
              <button
                className="btn btn-primary"
                onClick={() => handleSave(key)}
                disabled={saving[key]}
                style={{ marginBottom: 0 }}
              >
                {saving[key] ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

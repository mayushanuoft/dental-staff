import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listJobs } from '../../api/jobs.js';
import { listPositionTypes } from '../../api/positions.js';
import { getMyBusiness } from '../../api/businesses.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString();
}

function formatSalary(min, max) {
  if (!min && !max) return 'N/A';
  if (min && max) return `$${min} - $${max}/hr`;
  if (min) return `From $${min}/hr`;
  return `Up to $${max}/hr`;
}

export default function JobBrowse() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [positionTypes, setPositionTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [businessLocation, setBusinessLocation] = useState(null);
  const [activeCoordinates, setActiveCoordinates] = useState(null);
  const limit = 10;

  const [filters, setFilters] = useState({
    position_type_id: '',
    sort: 'updatedAt',
    order: 'asc',
    lat: '',
    lon: '',
  });

  const [useLocation, setUseLocation] = useState(false);

  const fetchPositionTypes = async () => {
    try {
      const res = await listPositionTypes({ limit: 100 });
      setPositionTypes(res.data.results || []);
    } catch {}
  };

  const fetchBusinessLocation = async () => {
    if (role !== 'BUSINESS') return;
    try {
      const res = await getMyBusiness();
      setBusinessLocation(res.data.location || null);
    } catch {}
  };

  const fetchJobs = async (pg = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit, sort: filters.sort, order: filters.order };
      if (filters.position_type_id) params.position_type_id = filters.position_type_id;
      const needsGeoSort = filters.sort === 'distance' || filters.sort === 'eta';
      const manualLat = filters.lat !== '' ? parseFloat(filters.lat) : NaN;
      const manualLon = filters.lon !== '' ? parseFloat(filters.lon) : NaN;
      const hasManualLocation = !Number.isNaN(manualLat) && !Number.isNaN(manualLon);

      if (hasManualLocation) {
        params.lat = manualLat;
        params.lon = manualLon;
      } else if (needsGeoSort) {
        let fallbackLocation = businessLocation;

        if (role === 'BUSINESS' && !fallbackLocation) {
          try {
            const res = await getMyBusiness();
            fallbackLocation = res.data.location || null;
            setBusinessLocation(fallbackLocation);
          } catch {}
        }

        if (fallbackLocation && !Number.isNaN(Number(fallbackLocation.lat)) && !Number.isNaN(Number(fallbackLocation.lon))) {
          params.lat = Number(fallbackLocation.lat);
          params.lon = Number(fallbackLocation.lon);
        } else {
          setError(
            role === 'BUSINESS'
              ? 'Set your clinic latitude and longitude in Business Profile, or enter coordinates here, to sort by distance or ETA.'
              : 'Latitude and longitude are required for distance or ETA sorting.'
          );
          setLoading(false);
          return;
        }
      }
      setActiveCoordinates(
        params.lat !== undefined && params.lon !== undefined
          ? { lat: params.lat, lon: params.lon }
          : null
      );
      const res = await listJobs(params);
      const data = res.data;
      setJobs(data.results || []);
      setTotalPages(data.totalPages || Math.ceil((data.count || 0) / limit) || 1);
    } catch (err) {
      setError('Failed to load jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPositionTypes();
  }, []);

  useEffect(() => {
    fetchBusinessLocation();
  }, [role]);

  useEffect(() => {
    fetchJobs(page);
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchJobs(1);
  };

  const handleAutoLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setFilters((f) => ({
            ...f,
            lat: pos.coords.latitude.toString(),
            lon: pos.coords.longitude.toString(),
          }));
          setUseLocation(true);
        },
        () => setError('Could not get your location.')
      );
    } else {
      setError('Geolocation not supported.');
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Browse Jobs</h1>
      </div>

      <form onSubmit={handleSearch} className="filter-bar">
        <div className="form-group">
          <label>Position Type</label>
          <select
            value={filters.position_type_id}
            onChange={(e) => setFilters((f) => ({ ...f, position_type_id: e.target.value }))}
          >
            <option value="">All Positions</option>
            {positionTypes.filter((pt) => !pt.hidden).map((pt) => (
              <option key={pt.id} value={pt.id}>{pt.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Sort By</label>
          <select value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}>
            <option value="updatedAt">Last Updated</option>
            <option value="start_time">Start Time</option>
            <option value="salary">Salary</option>
            <option value="distance">Distance</option>
            <option value="eta">ETA</option>
          </select>
        </div>
        <div className="form-group">
          <label>Order</label>
          <select value={filters.order} onChange={(e) => setFilters((f) => ({ ...f, order: e.target.value }))}>
            <option value="asc">Low to High</option>
            <option value="desc">High to Low</option>
          </select>
        </div>
        <div className="form-group">
          <label>Latitude</label>
          <input
            type="number"
            step="any"
            value={filters.lat}
            onChange={(e) => setFilters((f) => ({ ...f, lat: e.target.value }))}
            placeholder="e.g. 43.6532"
          />
        </div>
        <div className="form-group">
          <label>Longitude</label>
          <input
            type="number"
            step="any"
            value={filters.lon}
            onChange={(e) => setFilters((f) => ({ ...f, lon: e.target.value }))}
            placeholder="e.g. -79.3832"
          />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', paddingBottom: '0rem' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleAutoLocation}>
            📍 Use My Location
          </button>
          <button type="submit" className="btn btn-primary">Search</button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : jobs.length === 0 ? (
        <div className="empty-state">
          <p>No jobs found. Try adjusting your search filters.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {jobs.map((job) => (
            <div
              key={job.id}
              className="job-card"
              onClick={() => navigate(`/jobs/${job.id}`, { state: activeCoordinates || undefined })}
            >
              <div className="job-card-header">
                <div>
                  <div className="job-card-title">
                    {job.position_type?.name || 'Position'}
                  </div>
                  <div className="job-card-business">
                    {job.business?.business_name || 'Unknown Clinic'}
                  </div>
                </div>
                <span className={`badge badge-${(job.status || 'open').toLowerCase()}`}>
                  {job.status || 'OPEN'}
                </span>
              </div>

              <div className="job-card-details">
                <span className="job-card-detail">
                  💰 {formatSalary(job.salary_min, job.salary_max)}
                </span>
                <span className="job-card-detail">
                  📅 {formatDate(job.start_time)}
                </span>
                <span className="job-card-detail">
                  ⏱ Until {formatDate(job.end_time)}
                </span>
                {job.distance !== undefined && (
                  <span className="job-card-detail">
                    📍 {typeof job.distance === 'number' ? `${job.distance.toFixed(1)} km` : job.distance}
                  </span>
                )}
                {job.eta !== undefined && (
                  <span className="job-card-detail">
                    🚗 {job.eta} min ETA
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

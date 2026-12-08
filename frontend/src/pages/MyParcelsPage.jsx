import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../state/AuthContext';
import ParcelCard from '../components/ParcelCard';
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export default function MyParcelsPage() {
  const { token, logout } = useAuth(); const [parcels, setParcels] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState(''), [filter, setFilter] = useState('All'); const navigate = useNavigate();
  useEffect(() => { (async () => { try { const r = await fetch(`${API}/api/v1/parcels/my`, { headers: { Authorization: `Bearer ${token}` } }); if (r.status === 401) { logout(); navigate('/'); return; } if (!r.ok) throw Error(); const d = await r.json(); setParcels(d.parcels); } catch { setError('Unable to load your parcels. Please try again.'); } finally { setLoading(false); } })(); }, [token]);
  async function cancel(trackingId) { const p = parcels.find(x => x.trackingId === trackingId); try { const r = await fetch(`${API}/api/v1/parcels/${p._id}/cancel`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }); const d = await r.json(); if (!r.ok) throw Error(d.message); setParcels(old => old.map(x => x._id === p._id ? d.parcel : x)); } catch (e) { setError(e.message || 'Could not cancel parcel'); } }
  const visible = parcels.filter(p => filter === 'All' || p.status === filter);
  return <main><h1>My parcels</h1><label>Filter status<select value={filter} onChange={e => setFilter(e.target.value)}>{['All','booked','in-transit','out-for-delivery','delivered','cancelled'].map(x => <option key={x}>{x}</option>)}</select></label>{loading ? <p>Loading parcels…</p> : error ? <p className="error">{error}</p> : visible.length ? visible.map(p => <ParcelCard key={p._id} {...p} onCancel={cancel} />) : <p>No parcels found.</p>}</main>;
}

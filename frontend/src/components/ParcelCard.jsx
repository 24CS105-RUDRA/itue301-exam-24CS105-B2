const colors = { booked: '#2563eb', 'in-transit': '#ea580c', 'out-for-delivery': '#9333ea', delivered: '#15803d', cancelled: '#6b7280' };
export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  return <article className="card"><div className="row"><h3>{trackingId}</h3><span className="pill" style={{ background: colors[status] || '#555' }}>{status}</span></div><p>Destination: {destinationCity}</p><p>Weight: {weightKg} kg · Service: {serviceType} {serviceType === 'express' && <b className="express">EXPRESS</b>}</p><p>Charge: ₹{charge}</p>{status === 'booked' && <button onClick={() => onCancel(trackingId)}>Cancel</button>}</article>;
}

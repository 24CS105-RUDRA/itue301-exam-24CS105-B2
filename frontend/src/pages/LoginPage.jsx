import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../state/AuthContext';
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export default function LoginPage() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState('');
  const { login, token } = useAuth(); const navigate = useNavigate();
  async function submit(e) { e.preventDefault(); setError(''); try { const r = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); const d = await r.json(); if (!r.ok) throw Error(d.message); login(d); navigate(d.customer.role === 'agent' ? '/agent' : '/my-parcels'); } catch (err) { setError(err.message); } }
  return <main><h1>SwiftParcel login</h1>{token && <p>You are already signed in.</p>}<form onSubmit={submit}><label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><label>Password<input type="password" required value={password} onChange={e => setPassword(e.target.value)} /></label><button>Login</button></form>{error && <p className="error">{error}</p>}<p>New customer? Create an account using POST /api/v1/auth/register.</p></main>;
}

import { Link } from 'react-router-dom';
import { useAuth } from '../state/AuthContext';
export default function NavBar() {
  const { token, role, logout } = useAuth();
  return <nav><strong>SwiftParcel</strong><div><Link to="/">Login</Link>{token && <><Link to="/book">Book</Link><Link to="/my-parcels">My Parcels</Link>{role === 'agent' && <Link to="/agent">Agent Panel</Link>}<button onClick={logout}>Logout</button></>}</div></nav>;
}

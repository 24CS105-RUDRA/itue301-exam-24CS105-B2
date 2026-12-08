import { createContext, useContext, useState } from 'react';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('swiftparcel-session') || 'null') || { customer: null, token: null, role: null });
  function login(data) { const next = { customer: data.customer, token: data.token, role: data.customer.role }; localStorage.setItem('swiftparcel-session', JSON.stringify(next)); setSession(next); }
  function logout() { localStorage.removeItem('swiftparcel-session'); setSession({ customer: null, token: null, role: null }); }
  return <AuthContext.Provider value={{ ...session, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

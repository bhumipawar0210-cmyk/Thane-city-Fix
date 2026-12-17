import { Link } from 'react-router-dom';
import { useAuth } from './useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <Link to="/" className="logo">ThaneFix</Link>
      <div>
        <Link to="/">Home</Link>
        <Link to="/issues">Issues</Link>
        <Link to="/report">Report an Issue</Link>
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        {user ? (
          <button type="button" className="link-btn" onClick={logout}>Logout</button>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
import { Navigate, Route, Routes } from 'react-router-dom';
import Admin from './pages/Admin';
import Issues from './pages/Issues';
import Register from './pages/Register';
import ReportIssue from './pages/ReportIssue';
import Home from './pages/components/Home';
import Login from './pages/components/Login';
import Navbar from './pages/components/navbar';

function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/issues" element={<Issues />} />
          <Route path="/report" element={<ReportIssue />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

export default App;

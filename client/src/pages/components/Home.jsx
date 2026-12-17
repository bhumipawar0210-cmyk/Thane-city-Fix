import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div>
      <div className="hero">
        <h1>ThaneFix – Report. Track. Resolve.</h1>
        <p>
          A civic issue reporting platform for Thane citizens to report potholes, garbage,
          water leakage, streetlight and drainage problems, and track their resolution.
        </p>
        <Link to="/report" className="btn">Report an Issue</Link>{' '}
        <Link to="/issues" className="btn btn-light">View All Issues</Link>
      </div>

      <h2>Why this project? (SDG 11)</h2>
      <p>
        UN SDG 11 aims to make cities inclusive, safe, resilient and sustainable. Poor roads,
        waste management and water supply reduce quality of life. ThaneFix brings transparency
        and accountability to civic complaint handling.
      </p>

      <div className="grid">
        <div className="card"><h3>📝 Report</h3><p>Submit an issue with photo and locality.</p></div>
        <div className="card"><h3>👍 Support</h3><p>Upvote issues that affect many people.</p></div>
        <div className="card"><h3>✅ Track</h3><p>See status: Pending, In Progress, Resolved.</p></div>
      </div>
    </div>
  );
}
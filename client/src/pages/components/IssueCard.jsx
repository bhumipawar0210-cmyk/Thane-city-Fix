import { API } from '../../api';

export default function IssueCard({ issue, onUpvote, userId }) {
  const voted = userId && issue.upvotes.includes(userId);
  return (
    <div className="card">
      {issue.image && <img src={API + '/uploads/' + issue.image} alt={issue.title} />}
      <h3>{issue.title}</h3>
      <span className={'badge ' + issue.status.replace(' ', '')}>{issue.status}</span>
      <p>{issue.description}</p>
      <small>{issue.category} • {issue.area}</small>
      {issue.reportedBy && issue.reportedBy.name && <small> • by {issue.reportedBy.name}</small>}
      {issue.adminRemark && <p className="remark">Admin: {issue.adminRemark}</p>}
      {onUpvote && (
        <button className="upvote" onClick={() => onUpvote(issue._id)}>
          {voted ? '👍 Voted' : '👍 Upvote'} ({issue.upvotes.length})
        </button>
      )}
    </div>
  );
}
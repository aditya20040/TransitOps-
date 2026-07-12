const STATUS_TONE = {
  Available: 'green',
  'On Trip': 'blue',
  'In Shop': 'yellow',
  Retired: 'gray',
  Draft: 'gray',
  Dispatched: 'blue',
  Completed: 'green',
  Cancelled: 'red',
  'Off Duty': 'gray',
  Suspended: 'red',
  Active: 'yellow',
  Closed: 'green',
};

export default function StatusBadge({ status }) {
  const tone = STATUS_TONE[status] || 'gray';
  return (
    <span className={`badge badge-${tone}`}>
      <span className="badge-dot" />
      {status}
    </span>
  );
}

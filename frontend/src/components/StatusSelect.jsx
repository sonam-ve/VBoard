import React from 'react';

const TASK_STATUSES = ['Todo', 'In progress', 'Review', 'Done', 'Overdue'];
const LEAVE_STATUSES = ['Approved', 'Pending', 'Rejected'];

export function TaskStatusSelect({ value, onChange }) {
  return (
    <select className="status-sel" value={value} onChange={e => onChange(e.target.value)}>
      {TASK_STATUSES.map(s => <option key={s}>{s}</option>)}
    </select>
  );
}

export function LeaveStatusSelect({ value, onChange }) {
  return (
    <select className="status-sel" value={value} onChange={e => onChange(e.target.value)}>
      {LEAVE_STATUSES.map(s => <option key={s}>{s}</option>)}
    </select>
  );
}

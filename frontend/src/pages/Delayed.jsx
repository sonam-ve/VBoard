import React from 'react';
import Swal from 'sweetalert2';
import { useApp } from '../context/AppContext';
import Topbar from '../components/Topbar';
import MetricCard from '../components/MetricCard';
import Avatar from '../components/Avatar';
import { TaskStatusSelect } from '../components/StatusSelect';
import { put } from '../utils/api';
import { matchMember, matchProduct, fmtDate, daysDiff, taskStatusBadge, getTodayStr, localDateStr } from '../utils/helpers';

export default function Delayed() {
  const { members, products, tasks, refreshTasks } = useApp();
  const currentUserRole = localStorage.getItem('role');

  const delayed = tasks
    .filter(t => t.st !== 'Done' && t.due && localDateStr(t.due) < getTodayStr())
    .sort((a, b) => new Date(a.due) - new Date(b.due));

  const overdue   = delayed.filter(t => t.st === 'Overdue').length;
  const critical  = delayed.filter(t => daysDiff(t.due) > 3).length;
  const avgDelay  = delayed.length
    ? Math.round(delayed.reduce((a, t) => a + daysDiff(t.due), 0) / delayed.length)
    : 0;

  async function changeStatus(task, st) {
    try {
      await put(`/tasks/${task.id || task._id}`, { st });
      await refreshTasks();
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Delayed items" />
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard label="Overdue"      value={<span className="text-danger">{overdue}</span>}  topColor="#C8202F" icon="ti-alert-circle" />
          <MetricCard label="Delayed total" value={delayed.length} topColor="#C8202F" icon="ti-clock" />
          <MetricCard label="Critical >3d" value={critical} topColor="#C8202F" icon="ti-flame" />
          <MetricCard label="Avg delay"    value={avgDelay + 'd'} topColor="#2E5FA3" icon="ti-calendar-stats" />
        </div>

        <div className="card fade-up">
          <div className="card-hd">
            <span className="card-title flex items-center gap-2"><i className="ti ti-alert-triangle text-danger" />All delayed & overdue</span>
            <span className="badge badge-red">{delayed.length} items</span>
          </div>
          {delayed.length === 0
            ? <div className="empty-state"><i className="ti ti-circle-check text-4xl text-green-400 block mb-2" />No delayed items — great work!</div>
            : <div className="table-wrap">
                <table className="table" style={{ minWidth: 600 }}>
                  <thead><tr><th style={{minWidth:140}}>Task</th><th>Product</th><th>Assignee</th><th>Was due</th><th>Delay</th><th>Update status</th></tr></thead>
                  <tbody>
                    {delayed.map(t => {
                      const m = matchMember(members, t.mid);
                      const p = matchProduct(products, t.pid);
                      const d = daysDiff(t.due);
                      return (
                        <tr key={t._id}>
                          <td className="font-bold text-navy max-w-[180px] truncate" title={t.title}>{t.title}</td>
                          <td className="text-sm text-gray-600">{p?.name || '—'}</td>
                          <td>
                            <div className="flex items-center gap-1.5">
                              <Avatar member={m} size={22} />
                              <span className="text-xs text-gray-600">{m?.name || '—'}</span>
                            </div>
                          </td>
                          <td className="text-danger font-semibold text-sm">{fmtDate(t.due)}</td>
                          <td>
                            <span className={`badge ${d > 3 ? 'badge-red' : 'badge-amber'}`}>
                              <i className="ti ti-clock text-[10px]" />+{d}d
                            </span>
                          </td>
                          <td>{currentUserRole === 'Manager' ? <TaskStatusSelect value={t.st} onChange={st => changeStatus(t, st)} /> : <span className={`badge ${taskStatusBadge(t.st)}`}>{t.st}</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
          }
        </div>
      </div>
    </div>
  );
}

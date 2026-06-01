import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Topbar from '../components/Topbar';
import MetricCard from '../components/MetricCard';
import Avatar from '../components/Avatar';
import MemberFormModal from '../components/MemberFormModal';
import { TaskStatusSelect } from '../components/StatusSelect';
import { matchMember, matchProduct, getMemberId, fmtDate, daysDiff, taskStatusBadge, callTypeBadge, isOnLeaveToday, getTodayStr, localDateStr } from '../utils/helpers';
import { put, del } from '../utils/api';
import Swal from 'sweetalert2';

export default function Dashboard() {
  const { members, products, tasks, calls, leaves, refreshTasks, refreshMembers } = useApp();
  const navigate = useNavigate();
  const currentUserRole = localStorage.getItem('role');
  const [memberModal, setMemberModal] = useState(false);
  const [editMemberData, setEditMemberData] = useState(null);

  const onLeaveToday = leaves.filter(isOnLeaveToday);
  const overdue = tasks.filter(t => t.st === 'Overdue');
  const openBugs = tasks.filter(t => t.type === 'Bug' && t.st !== 'Done');
  const openTasks = tasks.filter(t => t.st !== 'Done');
  const todayCalls = calls.filter(c => c.date && localDateStr(c.date) === getTodayStr());
  const pending = leaves.filter(l => l.st === 'Pending');

  const delayed = tasks
    .filter(t => t.st !== 'Done' && t.due && localDateStr(t.due) < getTodayStr())
    .sort((a, b) => new Date(a.due) - new Date(b.due));

  const upcomingCalls = [...calls]
    .filter(c => c.date && localDateStr(c.date) >= getTodayStr())
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  async function changeStatus(task, st) {
    try {
      await put(`/tasks/${task.id || task._id}`, { st });
      refreshTasks();
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  function editMember(m) {
    setEditMemberData(m);
    setMemberModal(true);
  }

  async function removeMember(m) {
    const res = await Swal.fire({
      title: `Remove ${m.name}?`, icon: 'warning',
      showCancelButton: true, confirmButtonColor: '#C8202F', confirmButtonText: 'Delete'
    });
    if (!res.isConfirmed) return;
    try {
      await del(`/members/${getMemberId(m)}`);
      await refreshMembers();
      Swal.fire({ icon: 'success', title: 'Removed', timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  const statusColors = [
    ['In progress','#2E5FA3'],['Todo','#6B7280'],['Review','#5B21B6'],['Overdue','#C8202F'],['Done','#166534']
  ];

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Dashboard" />
      <div className="flex-1 overflow-y-auto p-5 space-y-4">

        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard label="Open tasks"    value={openTasks.length} sub={<span className="text-danger font-bold">{overdue.length} overdue</span>} topColor="#2E5FA3" icon="ti-checklist" />
          <MetricCard label="On leave today" value={onLeaveToday.length} sub={`of ${members.length} members`} topColor="#C8202F" icon="ti-beach" />
          <MetricCard label="Open bugs"      value={<span className="text-danger">{openBugs.length}</span>} sub={`across ${products.length} products`} topColor="#C8202F" icon="ti-bug" />
          <MetricCard label="Calls today"    value={todayCalls.length} sub={`${pending.length} leave approvals pending`} topColor="#5B21B6" icon="ti-phone-call" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Delayed */}
          <div className="card">
            <div className="card-hd">
              <span className="card-title flex items-center gap-2"><i className="ti ti-alert-triangle text-danger" />Delayed & overdue</span>
              <span className="badge badge-red">{delayed.length} items</span>
            </div>
            {delayed.length === 0
              ? <div className="empty-state"><i className="ti ti-circle-check text-3xl text-green-400 mb-2 block" />All tasks on track!</div>
              : delayed.slice(0, 6).map(t => {
                  const m = matchMember(members, t.mid);
                  const p = matchProduct(products, t.pid);
                  const d = daysDiff(t.due);
                  return (
                    <div key={t._id} className="flex items-center gap-3 py-2 border-b border-[#CBD5E8] last:border-0">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-navy truncate">{t.title}</div>
                        <div className="text-[11.5px] text-gray-500 mt-0.5">{m?.name || '—'} · {p?.name || '—'}</div>
                      </div>
                      <span className={`badge flex-shrink-0 ${d > 3 ? 'badge-red' : 'badge-amber'}`}>+{d}d</span>
                      {currentUserRole === 'Manager' ? <TaskStatusSelect value={t.st} onChange={st => changeStatus(t, st)} /> : <span className={`badge ${taskStatusBadge(t.st)}`}>{t.st}</span>}
                    </div>
                  );
                })
            }
          </div>

          {/* Upcoming calls */}
          <div className="card">
            <div className="card-hd">
              <span className="card-title flex items-center gap-2"><i className="ti ti-phone-call text-brand" />Upcoming client calls</span>
              <span className="badge badge-blue">Next {upcomingCalls.length}</span>
            </div>
            {upcomingCalls.length === 0
              ? <div className="empty-state"><i className="ti ti-calendar-off text-3xl text-gray-300 mb-2 block" />No upcoming calls</div>
              : upcomingCalls.map(c => {
                  const m = matchMember(members, c.mid);
                  const isToday = c.date && localDateStr(c.date) === getTodayStr();
                  return (
                    <div key={c._id} className="flex items-center gap-3 py-2.5 border-b border-[#CBD5E8] last:border-0">
                      <div className="w-16 flex-shrink-0">
                        <div className="text-xs font-bold text-gray-500">{isToday ? c.time : fmtDate(c.date)}</div>
                        {isToday && <div className="text-[10px] text-brand font-bold">Today</div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-navy">{c.client}</div>
                        <div className="text-[11.5px] text-gray-500 truncate">{c.purpose}</div>
                      </div>
                      <Avatar member={m} size={26} />
                      <span className={`badge flex-shrink-0 ${callTypeBadge(c.type)}`}>{c.type}</span>
                    </div>
                  );
                })
            }
          </div>
        </div>

        {/* Bottom 3 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Task status */}
          <div className="card">
            <div className="card-hd"><span className="card-title flex items-center gap-2"><i className="ti ti-chart-bar text-brand" />Task status</span></div>
            {statusColors.map(([s, c]) => {
              const n = tasks.filter(t => t.st === s).length;
              const pct = tasks.length ? Math.round(n / tasks.length * 100) : 0;
              return (
                <div key={s} className="flex items-center justify-between py-2 border-b border-[#CBD5E8] last:border-0">
                  <span className="text-sm flex items-center"><span className="dot" style={{ background: c }} />{s}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: pct + '%', background: c }} />
                    </div>
                    <strong className="text-sm text-navy w-5 text-right">{n}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          {/* On leave today */}
          <div className="card">
            <div className="card-hd"><span className="card-title flex items-center gap-2"><i className="ti ti-beach text-danger" />On leave today</span></div>
            {onLeaveToday.length === 0
              ? <div className="empty-state py-4 text-xs"><i className="ti ti-users text-2xl text-gray-300 block mb-1" />Everyone present</div>
              : onLeaveToday.map(l => {
                  const m = matchMember(members, l.mid);
                  return (
                    <div key={l._id} className="flex items-center gap-2.5 py-2 border-b border-[#CBD5E8] last:border-0">
                      <Avatar member={m} size={28} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-navy">{m?.name || '—'}</div>
                        <div className="text-[11px] text-gray-500">{fmtDate(l.from)} – {fmtDate(l.to)}</div>
                      </div>
                      <span className="badge badge-amber">{l.days}d</span>
                    </div>
                  );
                })
            }
          </div>

          {/* Bugs by product */}
          <div className="card">
            <div className="card-hd"><span className="card-title flex items-center gap-2"><i className="ti ti-bug text-danger" />Bugs by product</span></div>
            {products.map(p => {
              const pid = String(p.id || p._id);
              const n = tasks.filter(t => String(t.pid).trim() === pid && t.type === 'Bug' && t.st !== 'Done').length;
              return (
                <div key={pid} className="flex items-center justify-between py-2 border-b border-[#CBD5E8] last:border-0 cursor-pointer hover:bg-blue-50 -mx-4 px-4 transition-colors" onClick={() => navigate(`/product/${pid}`)}>
                  <span className="text-sm flex items-center gap-1.5">
                    <i className={`ti ${p.icon || 'ti-apps'} text-brand text-xs`} />
                    {p.name}
                  </span>
                  <span className={`badge ${n > 0 ? 'badge-red' : 'badge-gray'}`}>{n}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Team Members */}
        <div className="card fade-up">
          <div className="card-hd">
            <span className="card-title flex items-center gap-2"><i className="ti ti-users text-brand" />All team members</span>
            <div className="flex items-center gap-2">
              <span className="badge badge-blue">{members.length} members</span>
              {currentUserRole === 'Manager' && <button className="btn btn-navy btn-sm" onClick={() => { setEditMemberData(null); setMemberModal(true); }}>
                <i className="ti ti-plus" />Add
              </button>}
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                  <tr>
                    <th>Member</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th></th>
                  </tr>
              </thead>
              <tbody>
                {members.map(m => (
                  <tr key={m._id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Avatar member={m} size={28} />
                        <span className="font-bold text-navy">{m.name}</span>
                      </div>
                    </td>
                    <td className="text-gray-500 text-xs font-mono">{m.email || '\u2014'}</td>
                    <td className="text-gray-600">{m.role || '\u2014'}</td>
                    <td>
                      {currentUserRole === 'Manager' && (
                        <div className="flex gap-1.5">
                          <button className="btn btn-ghost btn-sm" onClick={() => editMember(m)}>
                            <i className="ti ti-edit" />
                          </button>
                          <button className="btn btn-del btn-sm" onClick={() => removeMember(m)}>
                            <i className="ti ti-trash" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <MemberFormModal
          open={memberModal}
          member={editMemberData}
          onClose={() => { setMemberModal(false); setEditMemberData(null); }}
          onSaved={refreshMembers}
        />

      </div>
    </div>
  );
}

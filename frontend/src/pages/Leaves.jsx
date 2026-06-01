import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { useApp } from '../context/AppContext';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import Avatar from '../components/Avatar';
import ExcelIO from '../components/ExcelIO';
import { LeaveStatusSelect } from '../components/StatusSelect';
import { post, put, del } from '../utils/api';
import { matchMember, fmtDate, leaveBadge, isOnLeaveToday } from '../utils/helpers';

const BLANK = { mid: '', type: 'Casual', from: '', to: '', st: 'Approved' };

export default function Leaves() {
  const { members, leaves, refreshLeaves } = useApp();
  const currentUserRole = localStorage.getItem('role');
  const [modal,      setModal]      = useState(false);
  const [form,       setForm]       = useState(BLANK);
  const [editId,     setEditId]     = useState(null);
  const [saving,     setSaving]     = useState(false);
  const [searchName, setSearchName] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  function openAdd() {
    setForm({ ...BLANK, mid: members[0] ? members[0].name : '' });
    setEditId(null);
    setModal(true);
  }

  function openEdit(l) {
    const m = matchMember(members, l.mid);
    setForm({
      mid:  m ? m.name : String(l.mid || ''),
      type: l.type || 'Casual',
      from: l.from ? new Date(l.from).toISOString().slice(0, 10) : '',
      to:   l.to   ? new Date(l.to).toISOString().slice(0, 10)   : '',
      st:   l.st   || 'Approved',
    });
    setEditId(String(l.id || l._id));
    setModal(true);
  }

  async function save() {
    if (!form.mid.trim()) return Swal.fire({ icon: 'warning', title: 'Select a member', confirmButtonColor: '#2E5FA3' });
    if (!form.from || !form.to) return Swal.fire({ icon: 'warning', title: 'Select dates', confirmButtonColor: '#2E5FA3' });
    if (new Date(form.to) < new Date(form.from))
      return Swal.fire({ icon: 'warning', title: 'To date must be after From date', confirmButtonColor: '#2E5FA3' });

    const days = Math.max(1, Math.round((new Date(form.to) - new Date(form.from)) / 86400000) + 1);
    const payload = { ...form, mid: form.mid.trim(), days };
    setSaving(true);
    try {
      if (editId) await put(`/leaves/${editId}`, payload);
      else await post('/leaves', payload);
      setModal(false);
      await refreshLeaves();
      Swal.fire({ icon: 'success', title: editId ? 'Leave updated!' : 'Leave added!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    } finally { setSaving(false); }
  }

  async function changeStatus(leave, st) {
    try {
      await put(`/leaves/${leave.id || leave._id}`, { st });
      await refreshLeaves();
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  async function remove(l) {
    const m = matchMember(members, l.mid);
    const name = m?.name || l.mid || '(unknown)';
    const res = await Swal.fire({
      title: `Delete leave for ${name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#C8202F',
      confirmButtonText: 'Delete',
    });
    if (!res.isConfirmed) return;
    try {
      await del(`/leaves/${l.id || l._id}`);
      await refreshLeaves();
      Swal.fire({ icon: 'success', title: 'Deleted', timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  const filteredLeaves = leaves.filter(l => {
    const m = matchMember(members, l.mid);
    const nameMatch = !searchName || (m?.name || '').toLowerCase().includes(searchName.toLowerCase()) || l.mid?.toLowerCase().includes(searchName.toLowerCase());
    const statusMatch = !statusFilter || l.st === statusFilter;
    return nameMatch && statusMatch;
  });

  const onLeaveToday = leaves.filter(isOnLeaveToday).length;
  const pending      = leaves.filter(l => l.st === 'Pending').length;

  const F = ({ lbl, children }) => (
    <div><label className="form-label">{lbl}</label>{children}</div>
  );

  return (
    <div className="flex flex-col h-full">
      <Topbar
        title="Leave management"
        action={currentUserRole === 'Manager' ? <ExcelIO collection="leaves" onUploaded={refreshLeaves} /> : null}
      />

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="metric-card" style={{ borderTopColor: '#C8202F' }}>
            <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1">
              <i className="ti ti-beach mr-1.5 text-danger" />On leave today
            </div>
            <div className="text-[28px] font-black text-navy">{onLeaveToday}</div>
          </div>
          <div className="metric-card" style={{ borderTopColor: '#92400E' }}>
            <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1">
              <i className="ti ti-clock mr-1.5" />Pending approval
            </div>
            <div className="text-[28px] font-black" style={{ color: pending > 0 ? '#92400E' : '#1B2A4A' }}>{pending}</div>
            <div className="text-[11.5px] text-gray-500 mt-1">{pending ? 'Needs attention' : 'All clear'}</div>
          </div>
          <div className="metric-card" style={{ borderTopColor: '#2E5FA3' }}>
            <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1">
              <i className="ti ti-file-text mr-1.5 text-brand" />Total records
            </div>
            <div className="text-[28px] font-black text-navy">{leaves.length}</div>
          </div>
          <div className="metric-card" style={{ borderTopColor: '#1B2A4A' }}>
            <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1">
              <i className="ti ti-users mr-1.5" />Team size
            </div>
            <div className="text-[28px] font-black text-navy">{members.length}</div>
          </div>
        </div>

        <div className="card fade-up">
          <div className="card-hd">
            <span className="card-title flex items-center gap-2">
              <i className="ti ti-calendar-event text-brand" />All leave records
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 pb-3">
            <div className="relative flex-1 max-w-xs">
              <i className="ti ti-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                className="input pl-8"
                placeholder="Search Member Name"
                value={searchName}
                onChange={e => setSearchName(e.target.value)}
              />
            </div>
            <select className="input w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="Approved">Approved</option>
              <option value="Pending">Pending</option>
              <option value="Rejected">Rejected</option>
            </select>
            <button className="btn btn-red flex-shrink-0" onClick={openAdd}>
              <i className="ti ti-plus" />Apply for leave
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th style={{ textAlign: 'center' }}>Days</th>
                  <th>Status</th>
                  <th>Update status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredLeaves.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      <div className="empty-state">No leave records</div>
                    </td>
                  </tr>
                ) : (
                  filteredLeaves.map(l => {
                    const m = matchMember(members, l.mid);
                    return (
                      <tr key={l._id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <Avatar member={m} size={26} />
                            <div>
                              <div className="font-bold text-navy text-sm">{m?.name || l.mid || '\u2014'}</div>
                              <div className="text-[11px] text-gray-500">{m?.role || ''}</div>
                            </div>
                          </div>
                        </td>
                        <td className="font-semibold">{l.type}</td>
                        <td className="font-semibold text-sm">{fmtDate(l.from)}</td>
                        <td className="font-semibold text-sm">{fmtDate(l.to)}</td>
                        <td className="text-center font-black text-navy">{l.days}</td>
                        <td><span className={`badge ${leaveBadge(l.st)}`}>{l.st}</span></td>
                        <td>{currentUserRole === 'Manager' ? <LeaveStatusSelect value={l.st} onChange={st => changeStatus(l, st)} /> : <span className={`badge ${leaveBadge(l.st)}`}>{l.st}</span>}</td>
                        <td>
                          {currentUserRole === 'Manager' && (
                            <div className="flex gap-1.5">
                              <button className="btn btn-ghost btn-sm" onClick={() => openEdit(l)}>
                                <i className="ti ti-edit" />
                              </button>
                              <button className="btn btn-del btn-sm" onClick={() => remove(l)}>
                                <i className="ti ti-trash" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <Modal
          title={editId ? 'Edit leave record' : 'Add leave'}
          icon="ti-beach"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-navy" onClick={save} disabled={saving}>
                <i className="ti ti-check" />{saving ? 'Saving\u2026' : editId ? 'Save changes' : 'Save leave'}
              </button>
            </>
          }
        >
          <div className="mb-3">
            <label className="form-label">Team member *</label>
            <select
              className="input"
              value={form.mid}
              onChange={e => setForm(p => ({ ...p, mid: e.target.value }))}
            >
              <option value="">\u2014 Select member \u2014</option>
              {members.map(m => (
                <option key={m._id} value={m.name}>
                  {m.name}{m.role ? ` \u2014 ${m.role}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-3">
            <F lbl="Leave type">
              <select
                className="input"
                value={form.type}
                onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
              >
                {['Casual', 'Sick', 'Earned', 'Optional'].map(t => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </F>
            <F lbl="Status">
              <select
                className="input"
                value={form.st}
                onChange={e => setForm(p => ({ ...p, st: e.target.value }))}
              >
                {['Approved', 'Pending', 'Rejected'].map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </F>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <F lbl="From date *">
              <input
                className="input"
                type="date"
                value={form.from}
                onChange={e => setForm(p => ({ ...p, from: e.target.value }))}
              />
            </F>
            <F lbl="To date *">
              <input
                className="input"
                type="date"
                value={form.to}
                onChange={e => setForm(p => ({ ...p, to: e.target.value }))}
              />
            </F>
          </div>

          {form.from && form.to && new Date(form.to) >= new Date(form.from) && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-sm text-brand font-semibold flex items-center gap-2">
              <i className="ti ti-calendar-stats" />
              {Math.max(1, Math.round((new Date(form.to) - new Date(form.from)) / 86400000) + 1)} day(s) leave
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

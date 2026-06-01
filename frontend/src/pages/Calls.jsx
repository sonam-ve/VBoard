import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { useApp } from '../context/AppContext';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import Avatar from '../components/Avatar';
import MetricCard from '../components/MetricCard';
import ExcelIO from '../components/ExcelIO';
import { post, put, del } from '../utils/api';
import { matchMember, fmtDate, callTypeBadge, getTodayStr, localDateStr } from '../utils/helpers';

const BLANK = { client: '', purpose: '', type: 'POC', date: '', time: '11:00 AM', dur: '45', mid: '' };

export default function Calls() {
  const { members, calls, refreshCalls } = useApp();
  const currentUserRole = localStorage.getItem('role');
  const [modal,  setModal]  = useState(false);
  const [form,   setForm]   = useState(BLANK);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  function openAdd() {
    setForm({ ...BLANK, mid: members[0] ? String(members[0].id || members[0]._id) : '' });
    setEditId(null); setModal(true);
  }

  async function save() {
    if (!form.client.trim()) return Swal.fire({ icon: 'warning', title: 'Client name required', confirmButtonColor: '#2E5FA3' });
    setSaving(true);
    try {
      const payload = { ...form, mid: String(form.mid).trim(), dur: String(form.dur) };
      if (editId) await put(`/calls/${editId}`, payload);
      else await post('/calls', payload);
      setModal(false);
      await refreshCalls();
      Swal.fire({ icon: 'success', title: editId ? 'Call updated!' : 'Call scheduled!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    } finally { setSaving(false); }
  }

  async function remove(c) {
    const res = await Swal.fire({ title: `Delete call with ${c.client}?`, icon: 'warning', showCancelButton: true, confirmButtonColor: '#C8202F', confirmButtonText: 'Delete' });
    if (!res.isConfirmed) return;
    try {
      await del(`/calls/${c.id || c._id}`);
      await refreshCalls();
      Swal.fire({ icon: 'success', title: 'Deleted', timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  const sorted = [...calls].sort((a, b) => new Date(a.date) - new Date(b.date));
  const todayCalls = calls.filter(c => c.date && localDateStr(c.date) === getTodayStr());



  return (
    <div className="flex flex-col h-full">
      <Topbar
        title="Client calls"
        action={
          <div className="flex gap-2">
            {currentUserRole === 'Manager' && <ExcelIO collection="calls" onUploaded={refreshCalls} />}
            {currentUserRole === 'Manager' && <button className="btn btn-red" onClick={openAdd}><i className="ti ti-phone-plus" />Schedule call</button>}
          </div>
        }
      />
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard label="Today"       value={todayCalls.length} topColor="#2E5FA3" icon="ti-calendar-event" />
          <MetricCard label="Total"       value={calls.length} topColor="#2E5FA3" icon="ti-phone-call" />
          <MetricCard label="POC calls"   value={calls.filter(c => c.type === 'POC').length} topColor="#C8202F" icon="ti-presentation" />
          <MetricCard label="Walkthroughs" value={calls.filter(c => c.type === 'Walkthrough').length} topColor="#1B2A4A" icon="ti-walk" />
        </div>

        <div className="card fade-up">
          <div className="card-hd">
            <span className="card-title flex items-center gap-2"><i className="ti ti-phone-call text-brand" />All client calls</span>
            <span className="badge badge-blue">{calls.length} total</span>
          </div>
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 680 }}>
              <thead><tr>
                <th>Client</th><th>Purpose</th><th>Date</th><th>Time</th><th>Duration</th><th>Owner</th><th>Type</th><th></th>
              </tr></thead>
              <tbody>
                {sorted.length === 0
                  ? <tr><td colSpan={8}><div className="empty-state">No calls scheduled</div></td></tr>
                  : sorted.map(c => {
                      const m = matchMember(members, c.mid);
                      const isToday = c.date && localDateStr(c.date) === getTodayStr();
                      return (
                        <tr key={c._id}>
                          <td className="font-bold text-navy">{c.client}</td>
                          <td className="text-sm text-gray-600 max-w-[160px] truncate" title={c.purpose}>{c.purpose}</td>
                          <td>
                            <div className="text-sm font-semibold">{fmtDate(c.date)}</div>
                            {isToday && <div className="text-[10px] text-brand font-bold">Today</div>}
                          </td>
                          <td className="text-sm font-semibold">{c.time}</td>
                          <td className="text-sm">{c.dur} min</td>
                          <td>
                            <div className="flex items-center gap-1.5">
                              <Avatar member={m} size={22} />
                              <span className="text-xs text-gray-600">{m?.name || '—'}</span>
                            </div>
                          </td>
                          <td><span className={`badge ${callTypeBadge(c.type)}`}>{c.type}</span></td>
                          <td>
                            {currentUserRole === 'Manager' && <button className="btn btn-del btn-sm" onClick={() => remove(c)}><i className="ti ti-trash" /></button>}
                          </td>
                        </tr>
                      );
                    })
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <Modal
          title={editId ? 'Edit call' : 'Schedule client call'}
          icon="ti-phone-call"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-navy" onClick={save} disabled={saving}>
                <i className="ti ti-check" />{saving ? 'Saving…' : 'Schedule call'}
              </button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="form-label">Client name *</label>
              <input className="input" value={form.client} onChange={e => setForm(p => ({...p, client: e.target.value}))} placeholder="e.g. Infosys" />
            </div>
            <div>
              <label className="form-label">Call type</label>
              <select className="input" value={form.type} onChange={e => setForm(p => ({...p, type: e.target.value}))}>
                <option>POC</option><option>Query</option><option>Walkthrough</option>
              </select>
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label">Purpose / agenda</label>
            <input className="input" value={form.purpose} onChange={e => setForm(p => ({...p, purpose: e.target.value}))} placeholder="Brief description" />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="form-label">Date</label>
              <input className="input" type="date" value={form.date} onChange={e => setForm(p => ({...p, date: e.target.value}))} />
            </div>
            <div>
              <label className="form-label">Time</label>
              <input className="input" value={form.time} onChange={e => setForm(p => ({...p, time: e.target.value}))} placeholder="11:00 AM" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Duration (min)</label>
              <input className="input" type="number" min={15} value={form.dur} onChange={e => setForm(p => ({...p, dur: e.target.value}))} />
            </div>
            <div>
              <label className="form-label">Owner</label>
              <select className="input" value={form.mid} onChange={e => setForm(p => ({...p, mid: e.target.value}))}>
                {members.map(m => <option key={m._id} value={String(m.id || m._id)}>{m.name}</option>)}
              </select>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

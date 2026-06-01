import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import Avatar from '../components/Avatar';
import ExcelIO from '../components/ExcelIO';
import { post, put, del } from '../utils/api';
import { getMemberId, fmtDate } from '../utils/helpers';

const AVC_OPTIONS = [
  { label: 'Navy',   val: '0' },
  { label: 'Blue',   val: '1' },
  { label: 'Red',    val: '2' },
  { label: 'Purple', val: '3' },
  { label: 'Green',  val: '4' },
  { label: 'Amber',  val: '5' },
];

const BLANK = { name: '', role: '', email: '', avc: '0', password: '', access: 'Member' };

const F = ({ lbl, children }) => (
  <div className="mb-3"><label className="form-label">{lbl}</label>{children}</div>
);

export default function Members() {
  const { members, refreshMembers } = useApp();
  const { user: currentUser } = useAuth();
  const currentUserRole = localStorage.getItem('role');
  const [modal, setModal]   = useState(false);
  const [form,  setForm]    = useState(BLANK);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  function openAdd() { setForm(BLANK); setEditId(null); setModal(true); }
  function openEdit(m) {
    setForm({ name: m.name, role: m.role || '', email: m.email || '', avc: String(m.avc || '0'), password: '', access: m.access || 'Member' });
    setEditId(getMemberId(m));
    setModal(true);
  }

  async function save() {
    if (!form.name.trim()) return Swal.fire({ icon: 'warning', title: 'Name required', confirmButtonColor: '#2E5FA3' });
    setSaving(true);
    try {
      if (editId) await put(`/members/${editId}`, form);
      else await post('/members', form);
      setModal(false);
      await refreshMembers();
      Swal.fire({ icon: 'success', title: editId ? 'Member updated!' : 'Member added!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    } finally { setSaving(false); }
  }

  async function remove(m) {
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

  const filteredMembers = search ? members.filter(m => m.name.toLowerCase().includes(search.toLowerCase())) : members;

  return (
    <div className="flex flex-col h-full">
      <Topbar
        title="Team members"
        action={
          <div className="flex gap-2">
            {currentUserRole === 'Manager' && <ExcelIO collection="members" onUploaded={refreshMembers} />}
            {currentUserRole === 'Manager' && <button className="btn btn-navy" onClick={openAdd}><i className="ti ti-plus" />Add member</button>}
          </div>
        }
      />
      <div className="flex-1 overflow-y-auto p-5">
        <div className="card fade-up">
          <div className="card-hd">
            <span className="card-title flex items-center gap-2"><i className="ti ti-users text-brand" />All members</span>
            <span className="badge badge-blue">{members.length} total</span>
          </div>
          <div className="flex items-center gap-2 px-4 pb-3">
            <div className="relative flex-1 max-w-xs">
              <i className="ti ti-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input className="input pl-8" placeholder="Search member name" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr>
                <th>Member</th><th>Role</th><th>Email</th><th>Access</th><th>Added</th><th></th>
              </tr></thead>
              <tbody>
                {filteredMembers.length === 0
                  ? <tr><td colSpan={6}><div className="empty-state">No members yet</div></td></tr>
                  : filteredMembers.map(m => (
                    <tr key={m._id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Avatar member={m} size={28} />
                          <span className="font-bold text-navy">{m.name}</span>
                        </div>
                      </td>
                      <td className="text-gray-600">{m.role || '—'}</td>
                      <td className="text-gray-500 text-xs font-mono">{m.email || '—'}</td>
                          <td><span className={`badge ${m.access === 'Manager' ? 'badge-red' : 'badge-blue'}`}>{m.access || 'Member'}</span></td>
                      <td className="text-gray-500 text-xs">{fmtDate(m.createdon)}</td>
                        <td>
                          {currentUserRole === 'Manager' && (
                            <div className="flex gap-1.5">
                              <button className="btn btn-ghost btn-sm" onClick={() => openEdit(m)}><i className="ti ti-edit" /></button>
                              <button className="btn btn-del btn-sm" onClick={() => remove(m)}><i className="ti ti-trash" /></button>
                            </div>
                          )}
                        </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <Modal
          title={editId ? 'Edit member' : 'Add team member'}
          icon="ti-user-plus"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-navy" onClick={save} disabled={saving}>
                <i className="ti ti-check" />{saving ? 'Saving…' : editId ? 'Save changes' : 'Add member'}
              </button>
            </>
          }
        >
          <F lbl="Full name *">
            <input className="input" value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="e.g. Priya Sharma" />
          </F>
          <div className="grid grid-cols-2 gap-3">
            <F lbl="Role">
              <input className="input" value={form.role} onChange={e => setForm(p => ({...p, role: e.target.value}))} placeholder="e.g. Backend Dev" />
            </F>
            <F lbl="Avatar color">
              <select className="input" value={form.avc} onChange={e => setForm(p => ({...p, avc: e.target.value}))}>
                {AVC_OPTIONS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
              </select>
            </F>
          </div>
          <F lbl="Email">
            <input className="input" type="email" value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} placeholder="email@company.com" />
          </F>
          {currentUser?.access === 'Manager' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <F lbl="Login password">
                  <input className="input" type="text" value={form.password} onChange={e => setForm(p => ({...p, password: e.target.value}))} placeholder={editId ? 'Leave blank to keep' : 'Set a password'} />
                </F>
                <F lbl="Access level">
                  <select className="input" value={form.access} onChange={e => setForm(p => ({...p, access: e.target.value}))}>
                    <option value="Member">Member</option>
                    <option value="Manager">Manager</option>
                  </select>
                </F>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

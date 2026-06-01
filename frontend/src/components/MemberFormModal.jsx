import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';
import { post, put } from '../utils/api';
import { getMemberId } from '../utils/helpers';

const AVC_OPTIONS = [
  { label: 'Navy',   val: '0' },
  { label: 'Blue',   val: '1' },
  { label: 'Red',    val: '2' },
  { label: 'Purple', val: '3' },
  { label: 'Green',  val: '4' },
  { label: 'Amber',  val: '5' },
];

const BLANK = { name: '', role: '', email: '', avc: '0' };

const MemberFormModal = React.memo(({ open, member, onClose, onSaved }) => {
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    if (open) {
      setForm(member ? { name: member.name, role: member.role || '', email: member.email || '', avc: String(member.avc || '0') } : BLANK);
      requestAnimationFrame(() => nameRef.current?.focus());
    }
  }, [open, member]);

  async function save() {
    if (!form.name.trim()) return Swal.fire({ icon: 'warning', title: 'Name required', confirmButtonColor: '#2E5FA3' });
    setSaving(true);
    try {
      if (member) await put(`/members/${getMemberId(member)}`, form);
      else await post('/members', form);
      onClose();
      if (onSaved) await onSaved();
      Swal.fire({ icon: 'success', title: member ? 'Member updated!' : 'Member added!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    } finally { setSaving(false); }
  }

  if (!open) return null;

  return createPortal(
    <div className="modal-wrap" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box fade-up">
        <div className="modal-hd">
          <div className="flex items-center gap-2.5">
            <i className="ti ti-user-plus text-white/80 text-lg" />
            <span className="text-base font-extrabold text-white font-display">{member ? 'Edit member' : 'Add team member'}</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <i className="ti ti-x text-sm" />
          </button>
        </div>
        <div className="modal-body">
          <div className="mb-3">
            <label className="form-label">Full name *</label>
            <input ref={nameRef} className="input" value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="e.g. Priya Sharma" />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="form-label">Role</label>
              <input className="input" value={form.role} onChange={e => setForm(p => ({...p, role: e.target.value}))} placeholder="e.g. Backend Dev" />
            </div>
            <div>
              <label className="form-label">Avatar color</label>
              <select className="input" value={form.avc} onChange={e => setForm(p => ({...p, avc: e.target.value}))}>
                {AVC_OPTIONS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">Email</label>
            <input className="input" type="email" value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} placeholder="email@company.com" />
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-navy" onClick={save} disabled={saving}>
            <i className="ti ti-check" />{saving ? 'Saving\u2026' : member ? 'Save changes' : 'Add member'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
});

export default MemberFormModal;

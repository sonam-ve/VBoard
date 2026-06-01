import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useApp } from '../context/AppContext';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import ExcelIO from '../components/ExcelIO';
import { post, put, del } from '../utils/api';
import { productStatusBadge } from '../utils/helpers';

const ICONS = [
  'ti-credit-card','ti-chart-bar','ti-fingerprint','ti-bell','ti-file','ti-cloud',
  'ti-database','ti-settings','ti-mail','ti-shield','ti-users','ti-world',
  'ti-lock','ti-activity','ti-code','ti-rocket','ti-api','ti-server'
];
const BLANK = { name: '', desc: '', icon: 'ti-credit-card', st: 'Active' };

export default function SASProducts() {
  const { products, tasks, refreshProducts } = useApp();
  const navigate = useNavigate();
  const currentUserRole = localStorage.getItem('role');
  const [modal,  setModal]  = useState(false);
  const [form,   setForm]   = useState(BLANK);
  const [selIco, setSelIco] = useState('ti-credit-card');
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Listen for sidebar "Add product" event
  useEffect(() => {
    const h = () => openAdd();
    window.addEventListener('open-add-product', h);
    return () => window.removeEventListener('open-add-product', h);
  }, []);

  function openAdd() {
    setForm(BLANK); setSelIco('ti-credit-card'); setEditId(null); setModal(true);
  }
  function openEdit(p, e) {
    e.stopPropagation();
    setForm({ name: p.name, desc: p.desc || '', icon: p.icon || 'ti-apps', st: p.st });
    setSelIco(p.icon || 'ti-apps');
    setEditId(String(p.id || p._id));
    setModal(true);
  }

  async function save() {
    if (!form.name.trim()) return Swal.fire({ icon: 'warning', title: 'Name required', confirmButtonColor: '#2E5FA3' });
    setSaving(true);
    try {
      const payload = { ...form, icon: selIco };
      if (editId) await put(`/products/${editId}`, payload);
      else await post('/products', payload);
      setModal(false);
      await refreshProducts();
      Swal.fire({ icon: 'success', title: editId ? 'Product updated!' : 'Product added!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    } finally { setSaving(false); }
  }

  async function remove(p, e) {
    e.stopPropagation();
    const res = await Swal.fire({
      title: `Delete "${p.name}"?`,
      text: 'All tasks under this product will also be deleted.',
      icon: 'warning', showCancelButton: true, confirmButtonColor: '#C8202F', confirmButtonText: 'Delete'
    });
    if (!res.isConfirmed) return;
    try {
      await del(`/products/${p.id || p._id}`);
      await refreshProducts();
      Swal.fire({ icon: 'success', title: 'Deleted', timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  const total = tasks.filter(t => t.st !== 'Done').length;
  const bugs  = tasks.filter(t => t.type === 'Bug' && t.st !== 'Done').length;

  return (
    <div className="flex flex-col h-full">
      <Topbar
        title="SAS products"
        action={
          <div className="flex gap-2">
            {currentUserRole === 'Manager' && <ExcelIO collection="products" onUploaded={refreshProducts} />}
            {currentUserRole === 'Manager' && <button className="btn btn-navy" onClick={openAdd}><i className="ti ti-plus" />Add product</button>}
          </div>
        }
      />
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Metrics */}
        <div className="grid grid-cols-3 gap-3">
          <div className="metric-card fade-up" style={{ borderTopColor: '#2E5FA3' }}>
            <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1"><i className="ti ti-apps mr-1.5 text-brand" />Products</div>
            <div className="text-[28px] font-black text-navy">{products.length}</div>
          </div>
          <div className="metric-card fade-up" style={{ borderTopColor: '#2E5FA3' }}>
            <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1"><i className="ti ti-checklist mr-1.5 text-brand" />Open tasks</div>
            <div className="text-[28px] font-black text-navy">{total}</div>
          </div>
          <div className="metric-card fade-up" style={{ borderTopColor: '#C8202F' }}>
            <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1"><i className="ti ti-bug mr-1.5 text-danger" />Open bugs</div>
            <div className="text-[28px] font-black text-danger">{bugs}</div>
          </div>
        </div>

        {/* Product cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 fade-up">
          {products.map(p => {
            const pid = String(p.id || p._id);
            const pt  = tasks.filter(t => String(t.pid).trim() === pid);
            const pb  = pt.filter(t => t.type === 'Bug' && t.st !== 'Done').length;
            const pov = pt.filter(t => t.st === 'Overdue').length;
            return (
              <div
                key={pid}
                className="bg-white border-2 border-[#CBD5E8] rounded-xl p-4 cursor-pointer hover:border-brand hover:shadow-card transition-all border-t-4"
                style={{ borderTopColor: '#2E5FA3' }}
                onClick={() => navigate(`/product/${pid}`)}
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-base font-black text-navy flex items-center gap-2">
                      <i className={`ti ${p.icon || 'ti-apps'} text-brand text-lg`} />
                      {p.name}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">{p.desc}</div>
                  </div>
                  <div className="flex gap-1.5 items-center">
                    <span className={`badge ${productStatusBadge(p.st)}`}>{p.st}</span>
                    {currentUserRole === 'Manager' && <button className="btn btn-ghost btn-sm" onClick={e => openEdit(p, e)}><i className="ti ti-edit" /></button>}
                    {currentUserRole === 'Manager' && <button className="btn btn-del btn-sm" onClick={e => remove(p, e)}><i className="ti ti-trash" /></button>}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {[['Tasks', pt.length, '#2E5FA3'], ['Bugs', pb, pb > 0 ? '#C8202F' : '#2E5FA3'], ['Overdue', pov, pov > 0 ? '#92400E' : '#2E5FA3']].map(([lbl, val, color]) => (
                    <div key={lbl} className="rounded-lg border-2 border-[#CBD5E8] p-2.5 border-t-[3px]" style={{ borderTopColor: color }}>
                      <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">{lbl}</div>
                      <div className="text-xl font-black mt-0.5" style={{ color }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {currentUserRole === 'Manager' && (
            <div
              className="border-[2.5px] border-dashed border-[#CBD5E8] rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer min-h-[140px] text-gray-400 hover:bg-blue-50 hover:border-brand hover:text-brand transition-all"
              onClick={openAdd}
            >
              <i className="ti ti-plus text-3xl" />
              <span className="text-sm font-bold">Add new SAS product</span>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <Modal
          title={editId ? 'Edit product' : 'Add SAS product'}
          icon="ti-apps"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-navy" onClick={save} disabled={saving}>
                <i className="ti ti-check" />{saving ? 'Saving…' : editId ? 'Save changes' : 'Add product'}
              </button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="form-label">Product name *</label>
              <input className="input" value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="e.g. SAS Payments" />
            </div>
            <div>
              <label className="form-label">Status</label>
              <select className="input" value={form.st} onChange={e => setForm(p => ({...p, st: e.target.value}))}>
                {['Active','Maintenance','Deprecated'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label">Description</label>
            <input className="input" value={form.desc} onChange={e => setForm(p => ({...p, desc: e.target.value}))} placeholder="Short description" />
          </div>
          <div>
            <label className="form-label">Icon</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {ICONS.map(ic => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setSelIco(ic)}
                  className={`w-9 h-9 rounded-lg border-2 flex items-center justify-center text-base transition-all
                    ${selIco === ic ? 'border-brand bg-blue-50 text-brand' : 'border-[#CBD5E8] text-gray-500 hover:border-brand hover:text-brand'}`}
                >
                  <i className={`ti ${ic}`} />
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

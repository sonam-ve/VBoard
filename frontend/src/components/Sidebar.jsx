import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import api, { post } from '../utils/api';
import logo from '../logo/logo.png';

const COLLECTION_RULES = [
  { keys: ['role'], name: 'members' },
  { keys: ['from'], name: 'leaves' },
  { keys: ['pid'], name: 'tasks' },
  { keys: ['purpose'], name: 'calls' },
  { keys: ['icon'], name: 'products' },
];

function detectCollection(rows) {
  if (!rows || !rows.length) return null;
  const headers = typeof rows[0] === 'string'
    ? rows.map(h => String(h).toLowerCase())
    : Object.keys(rows[0]).map(k => k.toLowerCase());
  for (const rule of COLLECTION_RULES) {
    if (rule.keys.some(k => headers.includes(k))) return rule.name;
  }
  return null;
}

const ACTIVE = 'bg-[#1e293b] text-white';
const INACTIVE = 'text-slate-800 hover:bg-slate-100';

function linkCls({ isActive }) {
  return `flex items-center gap-3 px-4 py-2.5 text-lg font-bold transition-all duration-200 rounded-lg mx-3 ${isActive ? ACTIVE : INACTIVE}`;
}

function subLinkCls({ isActive }) {
  return `flex items-center justify-between px-6 py-2 text-base font-bold transition-all duration-200 w-full text-left cursor-pointer ${isActive ? 'bg-[#1e293b] text-white' : 'text-slate-600 hover:text-black hover:bg-slate-100/80'}`;
}

export default function Sidebar() {
  const { products, tasks, refreshAll } = useApp();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const currentUserRole = localStorage.getItem('role');
  const fileRef = React.useRef();

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });

      // First pass: validate every sheet
      const valid = [];
      const invalid = [];
      for (const name of wb.SheetNames) {
        const ws = wb.Sheets[name];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
        if (!rows.length) continue;
        const collection = detectCollection(rows);
        if (collection) {
          valid.push({ name, collection, rows });
        } else {
          invalid.push(name);
        }
      }

      if (invalid.length) {
        return Swal.fire({
          icon: 'error',
          title: 'Upload cancelled!',
          text: `Unknown or invalid sheets found: ${invalid.join(', ')}. System only accepts members, products, tasks, calls, and leaves.`,
          confirmButtonColor: '#C8202F'
        });
      }

      if (!valid.length) {
        return Swal.fire({ icon: 'warning', title: 'Empty workbook', text: 'No sheets with data found.', confirmButtonColor: '#2E5FA3' });
      }

      // Second pass: upload valid sheets sequentially
      const imported = [];
      for (const { name, collection, rows } of valid) {
        await post('/excel/upload', { collection, rows });
        imported.push(`${name} (${collection})`);
      }

      await refreshAll();
      Swal.fire({
        icon: 'success',
        title: 'Upload complete!',
        html: `Imported: ${imported.join(', ')}`,
        confirmButtonColor: '#1B2A4A'
      });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Upload failed', text: err.response?.data?.error || err.message, confirmButtonColor: '#C8202F' });
    }
  }

  async function handleDownload() {
    try {
      const res = await api.get('/excel/download', { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'valuenable_export.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Download failed', text: err.response?.data?.error || err.message, confirmButtonColor: '#C8202F' });
    }
  }

  function NavItem({ to, icon, label, end }) {
    return (
      <div className="border-b border-gray-50 last:border-0">
        <NavLink to={to} end={end} className={linkCls}>
          {({ isActive }) => (
            <>
              <i className={`ti ${icon} text-sm ${isActive ? 'text-white' : 'text-slate-700'}`} />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      </div>
    );
  }

  return (
    <div className="w-[340px] h-screen bg-white border-r border-gray-200 flex flex-col pt-4 pb-4 fixed left-0 top-0 z-30">
      {/* Logo */}
      <div className="mb-2">
        <img src={logo} alt="ValuEnable Logo" className="h-10 w-auto object-contain mx-auto my-5" />
      </div>

      {/* Navigation */}
      <div className="overflow-y-auto space-y-0" style={{ flex: 1, scrollbarWidth: 'thin' }}>
        <NavItem to="/dashboard" icon="ti-layout-dashboard" label="Dashboard" />
        <NavItem to="/leaves" icon="ti-beach" label="Leaves" />
        <NavItem to="/tasks" icon="ti-checklist" label="Task tracker" />
        <NavItem to="/members" icon="ti-users" label="Member List" />
        <NavItem to="/sas" icon="ti-apps" label="SAS products" />

        {/* Products sub-section */}
        <div className="pt-3 pb-1">
          <div className="px-6 mb-1 text-lg font-bold text-slate-400 uppercase tracking-widest">Products</div>
          {products.map(p => {
            const pid = String(p.id || p._id);
            const cnt = tasks.filter(t => String(t.pid).trim() === pid.trim()).length;
            return (
              <div key={pid} className="border-b border-gray-50 last:border-0">
                <NavLink to={`/product/${pid}`} className={subLinkCls}>
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-2 truncate">
                        <i className={`ti ${p.icon || 'ti-apps'} text-sm ${isActive ? 'text-white' : 'text-slate-500'}`} />
                        <span className="truncate">{p.name}</span>
                      </span>
                      <span className={`text-base font-bold px-1.5 py-0.5 rounded-full ml-1 ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{cnt}</span>
                    </>
                  )}
                </NavLink>
              </div>
            );
          })}
          {currentUserRole === 'Manager' && (
            <button
              className="flex items-center gap-2 w-full px-6 py-2 text-base font-bold text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors text-left cursor-pointer"
              onClick={() => { navigate('/sas'); setTimeout(() => window.dispatchEvent(new CustomEvent('open-add-product')), 100); }}
            >
              <i className="ti ti-plus text-sm" />Add product
            </button>
          )}
        </div>

        {/* Reports */}
        <div className="pt-2">
          <div className="px-6 mb-1 text-lg font-bold text-slate-400 uppercase tracking-widest">Reports</div>
          <NavItem to="/delayed" icon="ti-alert-triangle" label="Delayed items" />
          <NavItem to="/calls" icon="ti-phone-call" label="Client calls" />
        </div>
      </div>

      {/* Bottom actions */}
      <div className="flex-shrink-0 border-t border-gray-200 pt-2 mt-2">
          <button
            className="flex items-center gap-3 w-full px-6 py-2.5 text-base font-bold text-slate-600 hover:text-red-600 hover:bg-red-50 transition-all duration-200 rounded-lg mx-3 w-[calc(100%-1.5rem)]"
            onClick={logout}
          >
            <i className="ti ti-logout text-sm text-slate-500" />Logout
        </button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleUpload} />
        <div className="px-3 pt-2 space-y-1">
          <button
            className="flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-base font-bold text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            onClick={handleDownload}
          >
            <i className="ti ti-download text-sm text-slate-400" />Download Excel
          </button>
          {currentUserRole === 'Manager' && (
            <button
              className="flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-base font-bold text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              onClick={() => fileRef.current.click()}
            >
              <i className="ti ti-upload text-sm text-slate-400" />Upload Excel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

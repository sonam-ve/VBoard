export const AVC_COLORS = [
  'bg-navy text-white',
  'bg-brand text-white',
  'bg-danger text-white',
  'bg-purple-700 text-white',
  'bg-emerald-700 text-white',
  'bg-amber-700 text-white',
  'bg-teal-700 text-white',
  'bg-rose-600 text-white',
];

export const AVC_HEX = [
  '#1B2A4A','#2E5FA3','#C8202F','#6D28D9','#047857','#92400E','#0F766E','#E11D48'
];

export function getAvcClass(avc) {
  const idx = parseInt(String(avc || 0)) % AVC_COLORS.length;
  return AVC_COLORS[idx];
}
export function getAvcHex(avc) {
  const idx = parseInt(String(avc || 0)) % AVC_HEX.length;
  return AVC_HEX[idx];
}

export function initials(name = '') {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

export function fmtDate(d) {
  if (!d) return '\u2014';
  const dt = new Date(d);
  if (isNaN(dt)) return '\u2014';
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
}

export function fmtDateInput(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt)) return '';
  return dt.toISOString().slice(0, 10);
}

export function daysDiff(dateStr) {
  if (!dateStr) return 0;
  const now = new Date();
  const due = new Date(dateStr);
  const diff = Math.round((now - due) / 86400000);
  return diff > 0 ? diff : 0;
}

export function getMemberId(member) {
  return String(member?.id || member?._id || '').trim();
}

export function getProductId(product) {
  return String(product?.id || product?._id || '').trim();
}

export function matchMember(members, mid) {
  const s = String(mid || '').trim();
  if (!s) return null;
  let m = members.find(m => m.name?.toLowerCase().trim() === s.toLowerCase());
  if (!m) m = members.find(m => String(m.id || m._id).trim() === s);
  // Fallback: match by decimal value of last 2 hex chars of _id (legacy Excel data)
  if (!m) {
    const n = parseInt(s, 10);
    if (!isNaN(n)) {
      m = members.find(m => {
        const hex = String(m._id || '').slice(-2);
        return hex && parseInt(hex, 16) === n;
      });
    }
  }
  return m || null;
}

export function matchProduct(products, pid) {
  const s = String(pid || '').trim();
  return products.find(p => String(p.id || p._id).trim() === s);
}

export function taskStatusBadge(st) {
  const map = {
    'Overdue':     'badge-red',
    'In progress': 'badge-blue',
    'Review':      'badge-purple',
    'Done':        'badge-green',
    'Todo':        'badge-gray',
  };
  return map[st] || 'badge-gray';
}

export function prioColor(p) {
  return p === 'High' ? '#C8202F' : p === 'Med' ? '#92400E' : '#6B7280';
}

export function callTypeBadge(t) {
  const map = { POC: 'badge-blue', Walkthrough: 'badge-navy', Query: 'badge-amber' };
  return map[t] || 'badge-gray';
}

export function leaveBadge(st) {
  const map = { Approved: 'badge-green', Pending: 'badge-amber', Rejected: 'badge-red' };
  return map[st] || 'badge-gray';
}

export function productStatusBadge(st) {
  const map = { Active: 'badge-green', Maintenance: 'badge-amber', Deprecated: 'badge-gray' };
  return map[st] || 'badge-gray';
}

export function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

export function localDateStr(date) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d)) return '';
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

export function isOnLeaveToday(leave) {
  if (!leave.from || !leave.to) return false;
  const today = getTodayStr();
  return leave.st === 'Approved' && localDateStr(leave.from) <= today && localDateStr(leave.to) >= today;
}

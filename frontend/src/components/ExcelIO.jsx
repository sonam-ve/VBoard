import React, { useRef } from 'react';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import { post } from '../utils/api';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function ExcelIO({ collection, onUploaded }) {
  const fileRef = useRef();

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

      if (rows.length === 0) {
        return Swal.fire({ icon: 'warning', title: 'Empty sheet', text: 'No data rows found.', confirmButtonColor: '#2E5FA3' });
      }

      const result = await post('/excel/upload', { collection, rows });
      await Swal.fire({
        icon: 'success',
        title: 'Upload complete!',
        html: `<b>${result.inserted}</b> inserted &nbsp;·&nbsp; <b>${result.modified}</b> updated<br><small>Total: ${result.total} rows processed</small>`,
        confirmButtonColor: '#1B2A4A',
      });
      onUploaded && onUploaded();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Upload failed', text: err.response?.data?.error || err.message, confirmButtonColor: '#C8202F' });
    }
  }

  async function handleDownload() {
    try {
      const a = document.createElement('a');
      a.href = `${API_BASE}/excel/download/${collection}`;
      a.download = `${collection}_export.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Download failed', text: err.message, confirmButtonColor: '#C8202F' });
    }
  }

  return (
    <div className="flex gap-2 items-center">
      <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleUpload} />
      <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current.click()}>
        <i className="ti ti-upload text-brand" />
        Import Excel
      </button>
      <button className="btn btn-ghost btn-sm" onClick={handleDownload}>
        <i className="ti ti-download text-brand" />
        Export Excel
      </button>
    </div>
  );
}

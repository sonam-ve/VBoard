import React, { useState } from 'react';
import { post } from '../utils/api';
import Swal from 'sweetalert2';
import logo from '../logo/logo.png';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please enter email and password'); return; }
    setBusy(true);
    try {
      const res = await post('/auth/login', { email, password });
      localStorage.setItem('token', res.token);
      localStorage.setItem('role', res.user.access);
      window.location.href = '/dashboard';
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Login failed';
      setError(msg);
      Swal.fire({ icon: 'error', title: 'Login failed', text: msg, confirmButtonColor: '#2E5FA3' });
    } finally { setBusy(false); }
  }

  return (
    <div className="h-screen flex items-center justify-center" style={{ background: '#F0F4FF' }}>
      <div className="bg-white rounded-2xl shadow-modal p-8 w-full max-w-sm border-2 border-[#CBD5E8]">
        <div className="text-center mb-6">
          <img src={logo} alt="ValuEnable Logo" className="h-16 w-auto object-contain mx-auto mb-6" />
          <p className="text-sm text-gray-500">Sign in to your account</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="form-label">Email</label>
            <input className="input" type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="form-label">Password</label>
            <input className="input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border-2 border-red-200 text-sm text-danger font-semibold">
              <i className="ti ti-alert-circle" />{error}
            </div>
          )}
          <button className="btn btn-navy w-full justify-center mt-2" disabled={busy}>
            <i className="ti ti-login" />{busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="text-[11px] text-gray-400 text-center mt-4">
          {/* Default: manager@valuenable.com / manager123 */}
        </p>
      </div>
    </div>
  );
}

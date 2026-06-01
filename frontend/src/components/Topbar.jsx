import React from 'react';
import { useApp } from '../context/AppContext';

export default function Topbar({ title, action }) {
  const { refreshAll } = useApp();

  return (
    <div className="bg-white border-b-2 border-[#CBD5E8] px-6 py-3 flex items-center justify-between flex-shrink-0">
      <h1 className="text-base font-black text-navy" style={{ fontFamily: 'Syne, sans-serif' }}>{title}</h1>
      <div className="flex items-center gap-2.5">
        <button
          onClick={refreshAll}
          className="w-8 h-8 rounded-lg border-2 border-[#CBD5E8] flex items-center justify-center text-gray-500 hover:text-brand hover:border-brand transition-colors"
          title="Refresh data"
        >
          <i className="ti ti-refresh text-sm" />
        </button>
        {action}
      </div>
    </div>
  );
}

import React from 'react';

export default function MetricCard({ label, value, sub, topColor = '#2E5FA3', icon }) {
  return (
    <div className="metric-card fade-up" style={{ borderTopColor: topColor }}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1.5">{label}</div>
          <div className="text-[28px] font-black text-navy leading-none">{value}</div>
          {sub && <div className="text-[11.5px] text-gray-500 mt-1.5">{sub}</div>}
        </div>
        {icon && (
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mt-0.5" style={{ background: topColor + '18' }}>
            <i className={`ti ${icon} text-xl`} style={{ color: topColor }} />
          </div>
        )}
      </div>
    </div>
  );
}

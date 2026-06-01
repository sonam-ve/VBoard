import React from 'react';

export default function Modal({ title, icon, onClose, children, footer }) {
  return (
    <div className="modal-wrap" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box fade-up">
        <div className="modal-hd">
          <div className="flex items-center gap-2.5">
            {icon && <i className={`ti ${icon} text-white/80 text-lg`} />}
            <span className="text-base font-extrabold text-white font-display">{title}</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <i className="ti ti-x text-sm" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

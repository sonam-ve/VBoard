import React from 'react';
import { initials, getAvcHex } from '../utils/helpers';

export default function Avatar({ member, size = 28 }) {
  if (!member) return <div style={{ width: size, height: size }} className="avatar bg-gray-300 text-gray-600 text-[10px]">?</div>;
  const hex = getAvcHex(member.avc);
  const fs  = Math.round(size * 0.36);
  return (
    <div
      className="avatar flex-shrink-0"
      style={{ width: size, height: size, background: hex, fontSize: fs }}
      title={member.name}
    >
      {initials(member.name)}
    </div>
  );
}

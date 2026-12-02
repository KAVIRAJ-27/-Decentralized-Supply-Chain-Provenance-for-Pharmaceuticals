import React from 'react';
import { BatchStatus } from '../types';

interface Props {
  status: BatchStatus | string;
}

export const StatusBadge: React.FC<Props> = ({ status }) => {
  let className = 'badge badge-manufactured';
  let dotColor = '#16A34A';
  let label = status.replace(/_/g, ' ');

  if (status.includes('IN_TRANSIT')) {
    className = 'badge badge-transit';
    dotColor = '#D97706';
  } else if (status.includes('RECEIVED')) {
    className = 'badge badge-received';
    dotColor = '#059669';
  } else if (status === 'DISPENSED') {
    className = 'badge badge-dispensed';
    dotColor = '#2563EB';
  } else if (status === 'RECALLED') {
    className = 'badge badge-recalled';
    dotColor = '#DC2626';
    label = 'RECALLED';
  }

  return (
    <span className={className}>
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: dotColor,
          flexShrink: 0,
        }}
      />
      {label}
    </span>
  );
};

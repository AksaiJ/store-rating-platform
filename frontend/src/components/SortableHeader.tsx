import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import React from 'react';
import { SortOrder } from '../types';

interface SortableHeaderProps {
  label: string;
  field: string;
  currentSortBy: string;
  currentSortOrder: SortOrder;
  onSort: (field: string) => void;
}

export const SortableHeader: React.FC<SortableHeaderProps> = ({
  label,
  field,
  currentSortBy,
  currentSortOrder,
  onSort,
}) => {
  const isActive = currentSortBy === field;

  return (
    <th>
      <button
        type="button"
        className={`sort-btn ${isActive ? 'active' : ''}`}
        onClick={() => onSort(field)}
        aria-label={`Sort by ${label}`}
      >
        <span>{label}</span>
        {isActive ? (
          currentSortOrder === 'asc' ? (
            <ArrowUp size={14} />
          ) : (
            <ArrowDown size={14} />
          )
        ) : (
          <ArrowUpDown size={13} style={{ opacity: 0.55 }} />
        )}
      </button>
    </th>
  );
};

import { Star } from 'lucide-react';
import React, { useState } from 'react';

interface StarDisplayProps {
  rating: number | null;
  count?: number;
}

export const StarDisplay: React.FC<StarDisplayProps> = ({ rating, count }) => {
  if (rating === null || rating === undefined) {
    return <span style={{ color: 'var(--text-light)' }}>No ratings yet</span>;
  }

  return (
    <span className="star-display">
      <Star size={16} fill="var(--star)" color="var(--star)" />
      <strong>{rating.toFixed(2).replace(/\.00$/, '')}</strong>
      {typeof count === 'number' && (
        <span style={{ color: 'var(--text-light)', fontSize: '0.8rem' }}>
          ({count})
        </span>
      )}
    </span>
  );
};

interface StarPickerProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export const StarPicker: React.FC<StarPickerProps> = ({ value, onChange, disabled }) => {
  const [hovered, setHovered] = useState<number>(0);
  const activeValue = hovered || value;

  return (
    <div className="star-interactive" role="radiogroup" aria-label="Rating from 1 to 5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= activeValue;
        return (
          <button
            key={star}
            type="button"
            className="star-btn"
            disabled={disabled}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(star)}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            aria-checked={value === star}
            role="radio"
          >
            <Star
              size={22}
              fill={filled ? 'var(--star)' : 'none'}
              color={filled ? 'var(--star)' : 'var(--star-empty)'}
            />
          </button>
        );
      })}
    </div>
  );
};

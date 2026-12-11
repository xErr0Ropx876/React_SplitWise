import React from 'react';
import { render, screen } from '@testing-library/react';
import SplitPreview from '../components/expenses/SplitPreview';

describe('SplitPreview Component', () => {
  const members = [
    { userId: { _id: 'u1', name: 'Rahul' } },
    { userId: { _id: 'u2', name: 'Priya' } },
    { userId: { _id: 'u3', name: 'Aman' } },
  ];

  test('renders equal split with remainder paise allocation', () => {
    render(
      <SplitPreview
        totalPaise={10000}
        splitType="equal"
        members={members}
        selectedIds={['u1', 'u2', 'u3']}
      />
    );

    expect(screen.getByText('Rahul')).toBeInTheDocument();
    expect(screen.getByText('₹33.34')).toBeInTheDocument();
    expect(screen.getAllByText('₹33.33')).toHaveLength(2);
  });

  test('shows remaining amount warning for incomplete exact split', () => {
    render(
      <SplitPreview
        totalPaise={100000}
        splitType="exact"
        members={members}
        selectedIds={['u1', 'u2']}
        exactValues={{ u1: '600', u2: '300' }}
      />
    );

    expect(screen.getByText(/Remaining to allocate:/i)).toBeInTheDocument();
  });
});

import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'Get started by creating your first item.',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-paper dark:bg-[#2C2A26] border-2 border-dashed border-ink dark:border-[#777166] rounded-[4px]">
      <div className="w-12 h-12 rounded-[4px] bg-butter border-2 border-ink shadow-nb-sm text-ink flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-serif text-xl font-bold text-ink dark:text-[#F5F0E6]">{title}</h3>
      <p className="text-sm text-muted dark:text-[#B7AFA1] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

import { format, formatDistanceToNow, isValid } from 'date-fns';

export const formatDate = (dateValue, pattern = 'dd MMM yyyy') => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (!isValid(d)) return '—';
  return format(d, pattern);
};

export const formatRelativeTime = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (!isValid(d)) return '';
  return formatDistanceToNow(d, { addSuffix: true });
};

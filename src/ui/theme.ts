export const c = {
  ground: '#EEF1EC', // cool paper
  card: '#FFFFFF',
  ink: '#14231C',
  muted: '#5C6B63',
  line: '#D5DCD3',
  accent: '#1F6F4A', // synced / primary
  pending: '#B26B00',
  pendingBg: '#FBF0DC',
  syncedBg: '#E1F1E8',
  error: '#B3261E',
};

export const OUTCOMES = [
  { key: 'sale', label: 'Sale made' },
  { key: 'follow_up', label: 'Follow up' },
  { key: 'no_interest', label: 'Not interested' },
  { key: 'shop_closed', label: 'Shop closed' },
] as const;

export const outcomeLabel = (k: string) => OUTCOMES.find((o) => o.key === k)?.label ?? k;

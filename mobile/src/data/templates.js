const c = { sage: '#6E9078', blue: '#6D87A8', lavender: '#8E7FB0', sand: '#B08A5E', teal: '#5F8F94' };

export const templates = [
  { name: 'Walk 10,000 steps', category: 'fitness', icon: 'walk', color: c.sage, type: 'numeric', unit: 'steps', target: 10000 },
  { name: 'Gym session', category: 'fitness', icon: 'barbell', color: c.sage, type: 'binary', period: 'weekly', target: 3 },
  { name: 'Stretch', category: 'fitness', icon: 'body', color: c.sage, type: 'timed', unit: 'min', target: 10 },
  { name: 'Drink water', category: 'nutrition', icon: 'water', color: c.blue, type: 'numeric', unit: 'glasses', target: 8 },
  { name: 'No added sugar', category: 'nutrition', icon: 'nutrition', color: c.sand, type: 'avoidance' },
  { name: 'Sleep 8 hours', category: 'sleep', icon: 'bed', color: c.blue, type: 'numeric', unit: 'hours', target: 8 },
  { name: 'Study', category: 'growth', icon: 'school', color: c.teal, type: 'timed', unit: 'min', target: 60 },
  { name: 'Read', category: 'growth', icon: 'book', color: c.teal, type: 'numeric', unit: 'pages', target: 20 },
  { name: 'Prayer', category: 'mindfulness', icon: 'moon', color: c.lavender, type: 'binary' },
  { name: 'Meditate', category: 'mindfulness', icon: 'leaf', color: c.lavender, type: 'timed', unit: 'min', target: 10 },
  { name: 'Gratitude journal', category: 'mindfulness', icon: 'heart', color: c.lavender, type: 'binary' },
];

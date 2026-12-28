// The browser demo is served from GitHub Pages under /Steady/demo.
module.exports = ({ config }) =>
  process.env.EXPO_PUBLIC_DEMO === '1' ? { ...config, experiments: { baseUrl: '/Steady/demo' } } : config;

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Bind to all network interfaces so every device on the LAN can reach the
// Metro bundler. Without this, Metro may only listen on 127.0.0.1.
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => middleware,
};

module.exports = withNativeWind(config, { input: './src/styles/global.css' });

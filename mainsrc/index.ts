import { registerRootComponent } from 'expo';
import 'react-native-url-polyfill/auto';
import 'react-native-get-random-values';
import App from './App';
import { initializeCache } from './lib/cache/cacheManager';

// Initialize cache on app startup
initializeCache().catch((error) => {
  console.error('Failed to initialize cache on startup:', error);
});

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

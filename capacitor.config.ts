import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cz.rytmus.app',
  appName: 'Rytmus',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;

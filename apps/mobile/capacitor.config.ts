import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kaieteur.eldorado',
  appName: 'Kaieteur',
  webDir: 'dist',
  // Beta: the demo API runs over plain HTTP on the local network, so the app is served
  // from an http:// origin to avoid mixed-content blocking. Switch to https for production.
  server: { androidScheme: 'https', iosScheme: 'capacitor' },
  android: { allowMixedContent: true },
  plugins: {
    SplashScreen: { launchShowDuration: 600, backgroundColor: '#06241a', showSpinner: false, launchAutoHide: true },
    StatusBar: { style: 'LIGHT', overlaysWebView: true },
    Keyboard: { resize: 'body' },
  },
};

export default config;

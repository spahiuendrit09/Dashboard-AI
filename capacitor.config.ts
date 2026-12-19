import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.dashboardai.app',
  appName: 'Dashboard AI',
  webDir: 'dist',
  backgroundColor: '#07060f',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    backgroundColor: '#07060f',
    allowMixedContent: true,
  },
}

export default config

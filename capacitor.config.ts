interface CapacitorAppConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    androidScheme?: string;
    iosScheme?: string;
  };
  plugins?: Record<string, Record<string, unknown>>;
}

const config: CapacitorAppConfig = {
  appId: 'com.islamramadan.fareedhussein',
  appName: 'القارئ فريد حسين',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 900,
      backgroundColor: '#F7F3EA',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#8D3C23',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#8D3C23',
    },
  },
};

export default config;

interface CapacitorPluginListenerHandle {
  remove: () => Promise<void> | void;
}

interface CapacitorAppPlugin {
  addListener?: ((
    eventName: 'backButton',
    listenerFunc: (event: {canGoBack?: boolean}) => void
  ) => Promise<CapacitorPluginListenerHandle>) &
    ((
      eventName: 'appStateChange',
      listenerFunc: (state: {isActive: boolean}) => void
    ) => Promise<CapacitorPluginListenerHandle>);
  exitApp?: () => Promise<void> | void;
}

function getCapacitorAppPlugin(): CapacitorAppPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap) return null;
  const fromPlugins = cap.Plugins?.App as CapacitorAppPlugin | undefined;
  if (fromPlugins) return fromPlugins;
  if (typeof cap.registerPlugin === 'function') {
    try {
      return cap.registerPlugin<CapacitorAppPlugin>('App');
    } catch {
      return null;
    }
  }
  return null;
}

export function isNativeCapacitorRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

export async function exitApplicationCleanly(): Promise<boolean> {
  const appPlugin = getCapacitorAppPlugin();
  if (isNativeCapacitorRuntime() && appPlugin?.exitApp) {
    try {
      await appPlugin.exitApp();
      return true;
    } catch {
      // fall through
    }
  }
  return false;
}

export async function registerNativeBackButtonListener(
  onBackPressed: () => void
): Promise<() => void> {
  if (!isNativeCapacitorRuntime()) return () => {};
  const appPlugin = getCapacitorAppPlugin();
  if (!appPlugin?.addListener) return () => {};

  try {
    const handle = await appPlugin.addListener('backButton', () => {
      onBackPressed();
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

export async function registerNativeAppStateListener(
  onAppStateChange: (isActive: boolean) => void
): Promise<() => void> {
  if (!isNativeCapacitorRuntime()) return () => {};
  const appPlugin = getCapacitorAppPlugin();
  if (!appPlugin?.addListener) return () => {};

  try {
    const handle = await appPlugin.addListener('appStateChange', (state) => {
      onAppStateChange(Boolean(state?.isActive));
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

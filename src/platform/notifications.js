let pluginPromise;
function isNativeCapacitor() {
  try { return Boolean(globalThis.Capacitor?.isNativePlatform?.() || globalThis.Capacitor?.getPlatform?.() === 'android'); }
  catch { return false; }
}
async function getPlugin() {
  if (!isNativeCapacitor()) return null;
  pluginPromise ||= import('@capacitor/local-notifications').then((module) => module.LocalNotifications).catch((error) => {
    console.warn('[NUMI] No se pudo cargar Local Notifications:', error);
    return null;
  });
  return pluginPromise;
}
function stableNumericId(id) {
  let hash = 2166136261;
  for (const char of String(id)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) % 2000000000 + 1;
}

export async function scheduleLocalAlert({ id, title = 'NUMI te recuerda', body, date, time }) {
  const plugin = await getPlugin();
  if (!plugin) return { scheduled: false, reason: 'native-unavailable' };
  const permission = await plugin.checkPermissions();
  const status = permission.display === 'granted' ? permission : await plugin.requestPermissions();
  if (status.display !== 'granted') return { scheduled: false, reason: 'permission-denied' };
  const at = new Date(`${date}T${time || '09:00'}:00`);
  if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) return { scheduled: false, reason: 'invalid-or-past-date' };
  const numericId = stableNumericId(id);
  const result = await plugin.schedule({ notifications: [{ id: numericId, title, body, schedule: { at, allowWhileIdle: true }, extra: { numiId: id } }] });
  return { scheduled: true, notificationId: numericId, exact: !result.warning, reason: result.warning ? 'inexact-fallback' : null };
}

export async function cancelLocalAlert(notificationId) {
  const plugin = await getPlugin();
  if (!plugin || !notificationId) return false;
  await plugin.cancel({ notifications: [{ id: Number(notificationId) }] });
  return true;
}

export async function checkNotificationAvailability() {
  const plugin = await getPlugin();
  if (!plugin) return { native: false, available: false };
  const permission = await plugin.checkPermissions();
  return { native: true, available: permission.display === 'granted', permission: permission.display };
}

export async function cancelAllLocalAlerts() {
  const plugin = await getPlugin();
  if (!plugin) return false;
  const pending = await plugin.getPending();
  const notifications = (pending.notifications || []).map(({ id }) => ({ id }));
  if (notifications.length) await plugin.cancel({ notifications });
  return true;
}

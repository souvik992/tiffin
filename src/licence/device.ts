// Which hardware id this POS's licence key is bound to. Windows and Mac: hardware.ts (a copy of DinePOS's licensing
// library; keep that file unchanged). Android: the device's ANDROID_ID, which the app passes in POS_ANDROID_ID (Android
// gives apps no other stable machine id; it stays the same when quickPOS is reinstalled on the device). Same scheme as
// DinePOS for Android ("android:<id>"). Without it every Android device would get the same id from its network name
// ("localhost"), and one key would unlock them all, so a missing id stops the POS instead.
import { formatHardwareId, hardwareId } from './hardware.ts';

const ANDROID_ID = /^[0-9a-f]{8,64}$/i;

export function deviceHardwareId(platform: string = process.platform, env: NodeJS.ProcessEnv = process.env): string {
  if (platform !== 'android') return hardwareId();
  const id = env.POS_ANDROID_ID ?? '';
  if (!ANDROID_ID.test(id)) throw new Error('The Android app did not pass this device id (POS_ANDROID_ID); the licence cannot be checked.');
  return formatHardwareId([`android:${id.toLowerCase()}`]);
}

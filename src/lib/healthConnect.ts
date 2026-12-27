import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  applyFitnessImport,
  type FitnessImportResult,
  type FitnessImportSummary,
  type ImportedDayPatch,
} from './fitnessImport';
import type { AppState, WorkoutEntry } from './types';

export interface HealthConnectAvailability {
  available: boolean;
  status: 'available' | 'update_required' | 'unavailable';
}

export interface HealthConnectPermissionStatus {
  granted: boolean;
  allGranted?: boolean;
  grantedCount: number;
  requiredCount: number;
}

export interface HealthConnectSyncPayload {
  dayPatches: ImportedDayPatch[];
  workouts: Array<Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>>;
  syncedAt: string;
  warnings: string[];
}

interface HealthConnectPluginInterface {
  checkAvailability(): Promise<HealthConnectAvailability>;
  checkHealthPermissions(): Promise<HealthConnectPermissionStatus>;
  requestHealthPermissions(): Promise<HealthConnectPermissionStatus>;
  openHealthConnectSettings(): Promise<void>;
  syncRecentData(options?: { days?: number }): Promise<HealthConnectSyncPayload>;
}

const HealthConnect = registerPlugin<HealthConnectPluginInterface>('HealthConnect');

const LAST_SYNC_KEY = 'rytmus_hc_last_sync';
const AUTO_SYNC_KEY = 'rytmus_hc_auto_sync';

export function isAndroidHealthConnectCapable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function getLastHealthConnectSync(): string | null {
  try {
    return localStorage.getItem(LAST_SYNC_KEY);
  } catch {
    return null;
  }
}

export function setLastHealthConnectSync(iso: string): void {
  try {
    localStorage.setItem(LAST_SYNC_KEY, iso);
  } catch {
    // ignore storage errors
  }
}

export function getHealthConnectAutoSync(): boolean {
  try {
    const val = localStorage.getItem(AUTO_SYNC_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setHealthConnectAutoSync(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_SYNC_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export async function hcCheckAvailability(): Promise<HealthConnectAvailability> {
  if (!isAndroidHealthConnectCapable()) {
    return { available: false, status: 'unavailable' };
  }
  return HealthConnect.checkAvailability();
}

export async function hcCheckPermissions(): Promise<HealthConnectPermissionStatus> {
  if (!isAndroidHealthConnectCapable()) {
    return { granted: false, allGranted: false, grantedCount: 0, requiredCount: 4 };
  }
  return HealthConnect.checkHealthPermissions();
}

export async function hcRequestPermissions(): Promise<HealthConnectPermissionStatus> {
  if (!isAndroidHealthConnectCapable()) {
    return { granted: false, allGranted: false, grantedCount: 0, requiredCount: 4 };
  }
  return HealthConnect.requestHealthPermissions();
}

export async function hcOpenSettings(): Promise<void> {
  if (!isAndroidHealthConnectCapable()) return;
  await HealthConnect.openHealthConnectSettings();
}

export async function syncFromHealthConnect(
  state: AppState,
  days = 14
): Promise<{
  nextState: AppState;
  summary: FitnessImportSummary;
  warnings: string[];
  syncedAt: string;
}> {
  const payload = await HealthConnect.syncRecentData({ days });
  const imported: FitnessImportResult = {
    dayPatches: Array.isArray(payload.dayPatches) ? payload.dayPatches : [],
    workouts: Array.isArray(payload.workouts) ? payload.workouts : [],
    filesProcessed: 1,
    warnings: Array.isArray(payload.warnings) ? payload.warnings : [],
  };
  const { nextState, summary } = applyFitnessImport(state, imported);
  const syncedAt = payload.syncedAt || new Date().toISOString();
  setLastHealthConnectSync(syncedAt);
  return { nextState, summary, warnings: imported.warnings, syncedAt };
}

export function formatHealthConnectSummary(summary: FitnessImportSummary): string {
  const parts: string[] = [];
  if (summary.stepsUpdated > 0) parts.push(`${summary.stepsUpdated} dní kroků`);
  if (summary.weightsUpdated > 0) parts.push(`${summary.weightsUpdated} vážení`);
  if (summary.sleepUpdated > 0) parts.push(`${summary.sleepUpdated} nocí spánku`);
  if (summary.workoutsAdded > 0) parts.push(`${summary.workoutsAdded} aktivit`);
  if (parts.length === 0) {
    return 'Health Connect: vše je aktuální.';
  }
  return `Health Connect: synchronizováno (${parts.join(', ')}).`;
}

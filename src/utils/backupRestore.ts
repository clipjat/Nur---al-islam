export const BACKUP_LOCAL_STORAGE_KEYS = [
  'noor_user_prefs',
  'noor_amal_tracker',
  'noor_tasbih_history_v1',
  'noor_tasbih_state',
  'noor_qaza_prayers_v1',
  'noor_dua_favorites',
  'noor_quiz_leaderboard_v1',
  'noor_quiz_highscore_v2',
  'noor_quiz_best_streak_v1',
  'noor_quiz_player_name_v1',
  'noor_ramadan_fasts',
  'noor_sunnah_daily_checklist_v1',
  'noor_quran_bookmarks',
  'noor_quran_reciter',
  'noor_quran_translation_audio',
  'noor_quran_keep_screen_on',
  'noor_quran_khatam_v1',
  'noor_quran_hifz_v1',
  'noor_quran_resume_v1',
  'noor_global_search_history_v1',
  'noor_daily_amal_reminder_v1',
  'noor_adhkar_progress_v1',
  'noor_jumuah_checklist_v1',
  'noor_jumuah_reminder_v1',
  'noor_smart_notif_config_v1',
  'noor_prayer_widget_prefs_v1',
  'noor_personal_duas_v1',
  'noor_sadaqah_log_v1',
  'noor_baby_name_favs_v1',
  'noor_quran_mushaf_prefs_v1',
  'noor_seerah_progress_v1',
  'noor_marital_progress_v1',
  'noor_kids_progress_v1',
  'noor_kids_daily_reminder_v1',
  'noor_kids_quiz_leaderboard_v1',
  'noor_kids_profiles_board_v1',
  'noor_kids_profile_snapshots_v1',
  'noor_hijri_day_offset_v1',
  'noor_dua_of_the_day_v1',
] as const;

export interface NoorBackupPayload {
  app: 'Nur-al-islam';
  version: number;
  exportedAt: string;
  data: Record<string, string>;
}

export function createNoorBackupPayload(): NoorBackupPayload {
  const data: Record<string, string> = {};
  for (const key of BACKUP_LOCAL_STORAGE_KEYS) {
    try {
      const val = localStorage.getItem(key);
      if (val !== null) {
        data[key] = val;
      }
    } catch {
      // ignore read errors
    }
  }
  return {
    app: 'Nur-al-islam',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function downloadNoorBackupFile(): number {
  const payload = createNoorBackupPayload();
  const keyCount = Object.keys(payload.data).length;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const datePart = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `nur-al-islam-backup-${datePart}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return keyCount;
}

export function restoreNoorBackupJson(rawText: string): {
  ok: boolean;
  restoredCount: number;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Partial<NoorBackupPayload>;
    if (
      !parsed ||
      parsed.app !== 'Nur-al-islam' ||
      !parsed.data ||
      typeof parsed.data !== 'object'
    ) {
      return {
        ok: false,
        restoredCount: 0,
        error: 'সঠিক Nur - al islam ব্যাকআপ ফাইল নয়।',
      };
    }

    const allowedSet = new Set<string>(BACKUP_LOCAL_STORAGE_KEYS);
    let restoredCount = 0;
    for (const [key, value] of Object.entries(parsed.data)) {
      if (allowedSet.has(key) && typeof value === 'string') {
        localStorage.setItem(key, value);
        restoredCount += 1;
      }
    }
    return {ok: true, restoredCount};
  } catch {
    return {
      ok: false,
      restoredCount: 0,
      error: 'ব্যাকআপ ফাইলটি পড়া যায়নি বা ফরম্যাট সঠিক নয়।',
    };
  }
}

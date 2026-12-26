export type AppTab =
  | 'dashboard'
  | 'prayers'
  | 'qibla'
  | 'quran'
  | 'qaida'
  | 'tasbih'
  | 'duas'
  | 'ramadan'
  | 'zakat'
  | 'faraid'
  | 'asmaulhusna'
  | 'qaza'
  | 'salahguide'
  | 'seerah'
  | 'masail'
  | 'cardmaker'
  | 'quizhadith'
  | 'hajjguide'
  | 'calendar'
  | 'sunnah'
  | 'adhkar'
  | 'mosques'
  | 'journal'
  | 'safar'
  | 'babynames'
  | 'marital'
  | 'ruqyah'
  | 'family'
  | 'kids'
  | 'privacy';

export type MazhabType = 'hanafi' | 'shafi';

export type CalculationMethodKey =
  | 'Karachi'
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'UmmAlQura'
  | 'Dubai'
  | 'NorthAmerica';

export interface CityLocation {
  id: string;
  nameBn: string;
  nameEn: string;
  lat: number;
  lng: number;
  country: string;
  timeZone: string;
  isCustomGps?: boolean;
}

export interface PrayerTimeItem {
  id: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  nameBn: string;
  nameAr: string;
  time: Date;
  formattedTime: string;
  isPrayer: boolean;
}

export interface ComputedPrayerSchedule {
  date: Date;
  prayers: PrayerTimeItem[];
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  tahajjudEnd: Date;
  midnight: Date;
  ishraq: Date;
  sehriEnd: Date;
  iftar: Date;
  currentPrayerId: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'tahajjud';
  currentPrayerNameBn: string;
  nextPrayerNameBn: string;
  nextPrayerTime: Date;
  remainingMs: number;
  arcProgress: number; // 0 to 1
  qiblaBearing: number; // degrees from North
  distanceToKaabaKm: number;
}

export interface SurahVerse {
  numberInSurah: number;
  arabic: string;
  transliteration: string;
  bengali: string;
}

export interface SurahInfo {
  id: number;
  nameBn: string;
  nameAr: string;
  meaningBn: string;
  revelationType: 'মাক্কী' | 'মাদানী';
  totalAyahs: number;
  audioUrl: string;
  featuredNote?: string;
  verses?: SurahVerse[];
}

export type HifzRecallMode = 'off' | 'hide-arabic' | 'hide-meaning' | 'hide-both';

export interface DuaItem {
  id: string;
  category:
    | 'সকাল ও সন্ধ্যা'
    | 'নামাজের দোয়া'
    | 'সালাতের পরের দোয়া'
    | 'নামাজ ও মসজিদ'
    | 'ঘুম ও জাগ্রত'
    | 'খাবার ও সফর'
    | 'ক্ষমা ও সুরক্ষা'
    | 'ঘর ও পরিবার'
    | 'সুস্থতা ও ইলম'
    | 'রোজা ও ইফতার'
    | 'কুরআনের রাব্বানা দোয়া'
    | 'হজ, ওমরাহ ও জানাজা';
  titleBn: string;
  arabic: string;
  pronunciationBn: string;
  meaningBn: string;
  reference: string;
}

export interface ZikrPreset {
  id: string;
  titleBn: string;
  arabic: string;
  meaningBn: string;
  defaultTarget: number;
}

export type AdhkarPeriod = 'morning' | 'evening';

export interface AdhkarItem {
  id: string;
  period: AdhkarPeriod;
  titleBn: string;
  arabic: string;
  pronunciationBn: string;
  meaningBn: string;
  targetCount: number;
  virtueBn: string;
  reference: string;
  quranAudioUrl?: string;
}

export interface AmalDayRecord {
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  quran: boolean;
  zikr: boolean;
  sadaqah: boolean;
}

export interface TasbihDayZikrEntry {
  titleBn: string;
  count: number;
}

export interface TasbihDayLog {
  dateKey: string;
  totalCount: number;
  byZikr: Record<string, TasbihDayZikrEntry>;
  updatedAt: number;
}

export interface DashboardWidgetsConfig {
  showPrayerArc: boolean;
  showMiniCalendar?: boolean;
  showSpecialAmal: boolean;
  showDuaOfTheDay: boolean;
  showAdFreeSupport: boolean;
  showAmalTracker: boolean;
  showAmalAnalytics?: boolean;
  showTasbihSummary: boolean;
  showDailyHadith: boolean;
  showQuickGrid: boolean;
}

export type DailyAmalReminderType = 'both' | 'dua' | 'surah';

export interface DailyAmalReminderConfig {
  enabled: boolean;
  hour: number;
  minute: number;
  type: DailyAmalReminderType;
}

export type KidsReminderFocus = 'mixed' | 'quiz' | 'challenge' | 'sunnah';

export interface KidsDailyReminderConfig {
  enabled: boolean;
  hour: number;
  minute: number;
  focus: KidsReminderFocus;
  skipIfCompletedToday: boolean;
}

export type BuiltinAlarmSound = 'azan-chime' | 'gentle-bell' | 'silent';
export type AlarmSoundType = BuiltinAlarmSound | `custom:${string}`;

export interface CustomAlarmSound {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
}

export interface PrayerAlarmConfig {
  enabled: boolean;
  minutesBefore: 0 | 5 | 10 | 15 | 30;
  soundType: AlarmSoundType;
  browserNotifications: boolean;
  prayers: {
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
  };
  prayerSounds?: {
    fajr?: AlarmSoundType;
    dhuhr?: AlarmSoundType;
    asr?: AlarmSoundType;
    maghrib?: AlarmSoundType;
    isha?: AlarmSoundType;
  };
  prayerMinutesBefore?: {
    fajr?: 0 | 5 | 10 | 15 | 30;
    dhuhr?: 0 | 5 | 10 | 15 | 30;
    asr?: 0 | 5 | 10 | 15 | 30;
    maghrib?: 0 | 5 | 10 | 15 | 30;
    isha?: 0 | 5 | 10 | 15 | 30;
  };
}

export type JamaatMinutesBefore = 0 | 5 | 10 | 15 | 20 | 30;

export interface PrayerJamaatSetting {
  enabled: boolean;
  /** Custom mosque Jama'at clock time in 24-hour HH:mm (city timezone), e.g. "05:45" */
  time: string;
  /** Minutes before Jama'at time to trigger the reminder */
  minutesBefore: JamaatMinutesBefore;
  /** Custom notification sound for this prayer's Jama'at reminder */
  soundType: AlarmSoundType;
}

export interface JamaatReminderConfig {
  enabled: boolean;
  browserNotifications: boolean;
  prayers: {
    fajr: PrayerJamaatSetting;
    dhuhr: PrayerJamaatSetting;
    asr: PrayerJamaatSetting;
    maghrib: PrayerJamaatSetting;
    isha: PrayerJamaatSetting;
  };
}

export type RamadanEventKey = 'sehri' | 'iftar';

export interface RamadanEventAlarmSetting {
  enabled: boolean;
  minutesBefore: 0 | 5 | 10 | 15 | 30 | 45 | 60;
  soundType: AlarmSoundType;
}

export interface RamadanAlarmConfig {
  enabled: boolean;
  browserNotifications: boolean;
  sehri: RamadanEventAlarmSetting;
  iftar: RamadanEventAlarmSetting;
}

export interface JumuahReminderConfig {
  enabled: boolean;
  hour: number;
  minute: number;
  asrDuaReminder: boolean;
}

export interface SmartNotificationConfig {
  quietHoursEnabled: boolean;
  quietStartHour: number;
  quietStartMinute: number;
  smartMergeEnabled: boolean;
  nightAmalCheckInEnabled: boolean;
  nightAmalCheckInHour: number;
  nightAmalCheckInMinute: number;
  morningAdhkarEnabled: boolean;
  eveningAdhkarEnabled: boolean;
}

export interface ShareCardPayload {
  badge: string;
  arabic?: string;
  bangla: string;
  reference: string;
}

export type AppThemePreset =
  | 'madina-green'
  | 'makkah-gold'
  | 'cream-paper'
  | 'midnight-dark'
  | 'fajr-dawn'
  | 'dhuhr-day'
  | 'asr-golden'
  | 'maghrib-sunset'
  | 'isha-night';

export function isDarkThemePreset(preset?: AppThemePreset): boolean {
  return preset === 'midnight-dark' || preset === 'isha-night';
}

export interface UserPreferences {
  userName: string;
  isDark: boolean;
  themePreset?: AppThemePreset;
  waqtAmbienceEnabled?: boolean;
  cityId: string;
  customGpsCity: CityLocation | null;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  statusBarPrayerEnabled?: boolean;
  widgets: DashboardWidgetsConfig;
  alarmConfig: PrayerAlarmConfig;
  jamaatConfig?: JamaatReminderConfig;
  ramadanAlarmConfig: RamadanAlarmConfig;
}

export interface MakruhWindowInfo {
  id: 'sunrise' | 'zawal' | 'sunset';
  titleBn: string;
  start: Date;
  end: Date;
  noteBn: string;
}

export interface LiveMakruhStatus {
  activeWindow: MakruhWindowInfo | null;
  activeRemainingMs: number;
  isAfterFajrMakruh: boolean;
  isAfterAsrMakruh: boolean;
  nextForbiddenWindow: MakruhWindowInfo | null;
  minutesUntilNextForbidden: number | null;
  allWindows: MakruhWindowInfo[];
}

export type PersonalDuaCategory =
  | 'পরিবার ও মা-বাবা'
  | 'রিজিক ও বরকত'
  | 'সুস্থতা ও শিফা'
  | 'দ্বীন ও ইলম'
  | 'ব্যক্তিগত চাওয়া';

export interface PersonalDuaEntry {
  id: string;
  title: string;
  content: string;
  category: PersonalDuaCategory;
  isAnswered: boolean;
  isPinned: boolean;
  answeredNote?: string;
  answeredAt?: number;
  createdAt: number;
  updatedAt: number;
}

export type SadaqahCategory =
  | 'এতিম ও মিসকিন'
  | 'মসজিদ ও মাদ্রাসা'
  | 'আত্মীয়-স্বজন'
  | 'ইলম ও দাওয়াহ'
  | 'সাধারণ সদকা';

export interface SadaqahEntry {
  id: string;
  amount: number;
  category: SadaqahCategory;
  dateKey: string; // YYYY-MM-DD
  note: string;
  isSecret?: boolean;
  createdAt: number;
}

export interface IslamicBabyName {
  id: string;
  nameBn: string;
  nameAr: string;
  meaningBn: string;
  gender: 'boy' | 'girl';
  category: 'কুরআনিক' | 'নবী ও সাহাবী' | 'সাহাবিয়াহ ও মহীয়সী' | 'গুণবাচক ও সুন্দর অর্থ';
  noteBn?: string;
}


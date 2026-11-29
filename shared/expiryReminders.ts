/**
 * Runtime-agnostic timezone-aware food expiry calculation, reminder triggers,
 * and idempotent deduplication engine.
 *
 * Defaults to `Asia/Kolkata` and supports any valid IANA timezone configured by the user.
 */

export const DEFAULT_REMINDER_TIMEZONE = 'Asia/Kolkata';

export type FoodDateType = 'expiry' | 'best_before' | 'use_by';

export type ReminderWindow = '3_days' | '1_day' | 'today' | 'overdue';

export interface ReminderItemInput {
  id: string;
  itemName: string;
  status: string;
  expiryDate?: string;
  dateType?: FoodDateType;
  storageZone?: string;
  quantity?: number;
  unit?: string;
}

export interface UserReminderPreferences {
  timezone?: string;
  enabled?: boolean;
  days3Before?: boolean;
  day1Before?: boolean;
  dayOfExpiry?: boolean;
  overdueNotice?: boolean;
  inAppEnabled?: boolean;
  pushEnabled?: boolean;
  emailEnabled?: boolean;
}

export interface GeneratedReminderNotification {
  id: string;
  dedupeKey: string;
  itemId: string;
  itemName: string;
  window: ReminderWindow;
  daysRemaining: number;
  dateType: FoodDateType;
  targetDate: string;
  localDate: string;
  timezone: string;
  severity: 'info' | 'warning' | 'urgent';
  title: string;
  message: string;
  safetyNote: string;
  read: boolean;
  createdAt: string;
}

export function isValidIanaTimezone(tz?: string | null): boolean {
  if (!tz || typeof tz !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz.trim() });
    return true;
  } catch {
    return false;
  }
}

export function resolveReminderTimezone(tz?: string | null): string {
  if (tz && isValidIanaTimezone(tz)) return tz.trim();
  return DEFAULT_REMINDER_TIMEZONE;
}

/**
 * Returns `YYYY-MM-DD` for `nowMs` in the user's configured timezone.
 */
export function getLocalDateYmd(timezone: string, nowMs = Date.now()): string {
  const safeTz = resolveReminderTimezone(timezone);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(nowMs));

  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

export function parseYmdToUtcDayNumber(ymd?: string | null): number | null {
  if (!ymd || typeof ymd !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d) || m < 1 || m > 12 || d < 1 || d > 31) {
    return null;
  }
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return Math.floor(utc / 86_400_000);
}

export function computeDaysRemainingInTimezone(
  targetYmd: string | undefined,
  timezone: string = DEFAULT_REMINDER_TIMEZONE,
  nowMs = Date.now()
): number | null {
  const targetDay = parseYmdToUtcDayNumber(targetYmd);
  if (targetDay === null) return null;
  const localTodayYmd = getLocalDateYmd(timezone, nowMs);
  const todayDay = parseYmdToUtcDayNumber(localTodayYmd);
  if (todayDay === null) return null;
  return targetDay - todayDay;
}

export function resolveReminderWindow(
  daysRemaining: number,
  prefs: UserReminderPreferences
): ReminderWindow | null {
  if (daysRemaining === 3 && prefs.days3Before !== false) return '3_days';
  if (daysRemaining === 1 && prefs.day1Before !== false) return '1_day';
  if (daysRemaining === 0 && prefs.dayOfExpiry !== false) return 'today';
  if (daysRemaining < 0 && daysRemaining >= -7 && prefs.overdueNotice !== false) return 'overdue';
  return null;
}

export function buildReminderDedupeKey(
  itemId: string,
  window: ReminderWindow,
  localDateYmd: string
): string {
  const safeItem = String(itemId || 'item').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  return `rem_${safeItem}_${window}_${localDateYmd}`;
}

export function formatReminderMessage(params: {
  itemName: string;
  window: ReminderWindow;
  daysRemaining: number;
  dateType: FoodDateType;
  targetDate: string;
  language?: string;
}): { title: string; message: string; severity: 'info' | 'warning' | 'urgent'; safetyNote: string } {
  const lang = params.language || 'en';
  const name = params.itemName;
  const dateLabel =
    params.dateType === 'use_by'
      ? lang === 'hi'
        ? 'यूज़-बाय तारीख'
        : lang === 'gu'
          ? 'યુઝ-બાય તારીખ'
          : 'Use-By Date'
      : params.dateType === 'best_before'
        ? lang === 'hi'
          ? 'बेस्ट-बिफोर तारीख'
          : lang === 'gu'
            ? 'બેસ્ટ-બિફોર તારીખ'
            : 'Best-Before Date'
        : lang === 'hi'
          ? 'एक्सपायरी तारीख'
          : lang === 'gu'
            ? 'એક્સપાયરી તારીખ'
            : 'Expiry Date';

  const safetyNote =
    lang === 'hi'
      ? 'सुरक्षा सूचना: तारीख और फोटो से अदृश्य बैक्टीरिया की पुष्टि नहीं होती। संशय हो तो उपयोग न करें।'
      : lang === 'gu'
        ? 'સુરક્ષા નોંધ: તારીખ અને ફોટો અદ્રશ્ય બેક્ટેરિયાની ખાતરી આપતા નથી. શંકા હોય તો ઉપયોગ ટાળો.'
        : 'Safety note: Dates and visuals cannot prove invisible microbiological safety. When in doubt, discard safely.';

  if (params.window === 'overdue') {
    const overdueDays = Math.abs(params.daysRemaining);
    return {
      severity: 'urgent',
      title:
        lang === 'hi'
          ? `${name} की तारीख बीत चुकी है`
          : lang === 'gu'
            ? `${name} ની તારીખ પૂર્ણ થઈ છે`
            : `${name} passed its ${dateLabel}`,
      message:
        lang === 'hi'
          ? `${name} (${dateLabel}: ${params.targetDate}) ${overdueDays} दिन पहले समाप्त हो चुका है। जांचें और यदि सुरक्षित न हो तो हटा दें।`
          : lang === 'gu'
            ? `${name} (${dateLabel}: ${params.targetDate}) ${overdueDays} દિવસ પહેલાં પૂર્ણ થયું છે. જો સુરક્ષિત ન લાગે તો દૂર કરો.`
            : `${name} passed its ${dateLabel} (${params.targetDate}) ${overdueDays} day(s) ago. Inspect carefully or discard safely.`,
      safetyNote,
    };
  }

  if (params.window === 'today') {
    return {
      severity: 'urgent',
      title:
        lang === 'hi'
          ? `${name} आज उपयोग करें`
          : lang === 'gu'
            ? `${name} આજે જ ઉપયોગ કરો`
            : `${name}: ${dateLabel} is today`,
      message:
        lang === 'hi'
          ? `${name} की ${dateLabel} आज (${params.targetDate}) है। उपयोग से पहले जांच लें।`
          : lang === 'gu'
            ? `${name} ની ${dateLabel} આજે (${params.targetDate}) છે. ઉપયોગ પહેલાં તપાસો.`
            : `${name} reaches its ${dateLabel} today (${params.targetDate}). Prioritize cooking or inspect before use.`,
      safetyNote,
    };
  }

  if (params.window === '1_day') {
    return {
      severity: 'warning',
      title:
        lang === 'hi'
          ? `${name} कल समाप्त हो रहा है`
          : lang === 'gu'
            ? `${name} આવતીકાલે પૂર્ણ થશે`
            : `${name} due tomorrow (${params.targetDate})`,
      message:
        lang === 'hi'
          ? `${name} की ${dateLabel} में केवल 1 दिन शेष है। आज के भोजन में प्राथमिकता दें।`
          : lang === 'gu'
            ? `${name} ની ${dateLabel} માં માત્ર 1 દિવસ બાકી છે. આજે રસોઈમાં પ્રાથમિકતા આપો.`
            : `${name} has 1 day left before its ${dateLabel} (${params.targetDate}). Plan to use it soon.`,
      safetyNote,
    };
  }

  return {
    severity: 'info',
    title:
      lang === 'hi'
        ? `${name} 3 दिनों में समाप्त होगा`
        : lang === 'gu'
          ? `${name} 3 દિવસમાં પૂર્ણ થશે`
          : `${name} due in 3 days`,
    message:
      lang === 'hi'
        ? `${name} की ${dateLabel} ${params.targetDate} (3 दिन शेष) है। रेस्क्यू रेसिपी देख सकते हैं।`
        : lang === 'gu'
          ? `${name} ની ${dateLabel} ${params.targetDate} (3 દિવસ બાકી) છે. રેસીપી વિકલ્પ જુઓ.`
          : `${name} approaches its ${dateLabel} on ${params.targetDate} (3 days left). Check rescue recipes to prevent waste.`,
    safetyNote,
  };
}

/**
 * Evaluates active pantry items for reminder notifications without producing duplicates.
 */
export function evaluateExpiryReminders(params: {
  items: ReminderItemInput[];
  preferences?: UserReminderPreferences;
  existingDedupeKeys?: Set<string>;
  language?: string;
  nowMs?: number;
}): GeneratedReminderNotification[] {
  const nowMs = params.nowMs ?? Date.now();
  const prefs = params.preferences || {};
  if (prefs.enabled === false) return [];

  const timezone = resolveReminderTimezone(prefs.timezone);
  const localDate = getLocalDateYmd(timezone, nowMs);
  const existingKeys = params.existingDedupeKeys || new Set<string>();
  const generated: GeneratedReminderNotification[] = [];
  const createdAt = new Date(nowMs).toISOString();

  for (const item of params.items) {
    if (item.status !== 'active' || !item.expiryDate) continue;
    const daysRemaining = computeDaysRemainingInTimezone(item.expiryDate, timezone, nowMs);
    if (daysRemaining === null) continue;

    const window = resolveReminderWindow(daysRemaining, prefs);
    if (!window) continue;

    const dedupeKey = buildReminderDedupeKey(item.id, window, localDate);
    if (existingKeys.has(dedupeKey)) continue;
    existingKeys.add(dedupeKey);

    const dateType: FoodDateType = item.dateType || 'best_before';
    const copy = formatReminderMessage({
      itemName: item.itemName,
      window,
      daysRemaining,
      dateType,
      targetDate: item.expiryDate,
      language: params.language,
    });

    generated.push({
      id: dedupeKey,
      dedupeKey,
      itemId: item.id,
      itemName: item.itemName,
      window,
      daysRemaining,
      dateType,
      targetDate: item.expiryDate,
      localDate,
      timezone,
      severity: copy.severity,
      title: copy.title,
      message: copy.message,
      safetyNote: copy.safetyNote,
      read: false,
      createdAt,
    });
  }

  return generated.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

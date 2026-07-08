# 📒 דף שליפה — ApprovalFlow (מעודכן לסוף חלק ב')

## 🧩 השירותים (מה שאני כותבת)

| שירות | תפקיד | פורט | חשוף החוצה? |
|---|---|---|---|
| api-gateway | דלת כניסה יחידה + rate limit (60/דקה) + העברה פנימה | 3000 | ✅ היחיד! |
| intake | קליטה: הגשה, כפילויות, סטטוס, פרסום אירוע | 3001 | ❌ פנימי |
| decision | 🔜 חלק ג' — בדיקות, סוכן AI, ראוטר, תור אנושי | — | ❌ |
| payment | 🔜 חלק ד' — saga תשלום + תקציבים | — | ❌ |

**תשתית (מוכן, לא שלי):** redis (המחסן) · sidecar של Dapr לכל שירות (המתווך) · placement (עוזר Dapr).

## 📁 הקבצים בכל שירות (התבנית)

```
services/<שם>/src/
  index.ts          ← הצתה: יוצר שרת, רושם controllers, listen
  controllers/      ← המלצר: HTTP בלבד (400/404/202), אפס לוגיקה עסקית
  usecases/         ← השף: כל ההחלטות העסקיות (+ קובץ types)
  repositories/     ← המחסנאי: היחיד שמדבר עם Dapr
```
כיוון חד-סטרי: controller → usecase → repository. בלי דילוגים.

## 🚦 הסטטוסים של חשבונית (ה-union המלא)

`received` (התקבלה) → `checking` (בבדיקה) → ואז אחד מ:
- `auto_approved` → `paying` → `paid` ✅ / `payment_failed` ❌
- `pending_review` (מחכה לאדם) → אישור/דחייה → ממשיך/`rejected`
- `duplicate` (כפילות — נעצרת מיד)
- `needs_info` (חסר מידע)

כרגע בשימוש בפועל: `received`, `duplicate`. השאר מחכים לחלקים ג'-ד'.

## 🗄️ המפתחות ב-Redis (דרך Dapr statestore)

| מפתח | מה בפנים |
|---|---|
| `intake\|\|<trackingId>` | רשומת סטטוס: status, reason, correlationId, פרטי חשבונית |
| `intake\|\|idempotency:<vendor>\|<invoiceNumber>\|<total>` | טביעת אצבע → trackingId המקורי |

(התחילית `intake\|\|` — Dapr מוסיף לבד, לפי שם השירות.)

## 🌐 הכתובות (מבחוץ — הכל דרך ה-gateway, פורט 3000)

| מה | כתובת |
|---|---|
| הגשת חשבונית | `POST /api/invoices` → עונה 202 + trackingId |
| בירור סטטוס | `GET /api/invoices/<trackingId>` → הרשומה או 404 |
| דופק gateway | `GET /healthz` |

בפנים (שירות↔שירות): service invocation דרך Dapr — לפי *שם* שירות, לא כתובת.

## 📬 האירועים (pub/sub, רכיב "pubsub")

| אירוע | מי מפרסם | מי מאזין |
|---|---|---|
| `invoice.submitted` | intake (אחרי הגשה תקינה, לא-כפילות) | 🔜 decision |
| `decision.approved` / `decision.rejected` / `decision.escalated` | 🔜 decision | 🔜 payment / intake |
| `payment.completed` / `payment.failed` | 🔜 payment | 🔜 intake |

## 🔑 עקרונות שחוזרים בכל מקום (לפרזנטציה)

1. **ערכים בקונפיג, לא בקוד** — פורטים, מכסת rate-limit, תקרת $250.
2. **חושפים רק מה שחייב** — רק ה-gateway פתוח; redis ו-intake פנימיים.
3. **הסוכן ממליץ, קוד מחליט** — הראוטר הדטרמיניסטי (🔜 חלק ג').
4. **State מחוץ לשירות** — הכל ב-Redis, לכן ריסטרט לא מאבד כלום.
5. **כשל מפורש, לא שקט** — 502 מה-gateway, לוג צועק על כשל פרסום.
6. **הודעה במקום שיחה** — pub/sub בין שירותים; קריסה = תור שמחכה, לא אובדן.

## 🖥️ פקודות היום-יום

```powershell
docker compose up -d          # להרים (אחרי שינוי קוד: --build)
docker ps                     # מי רץ
docker compose logs <שם>      # מה הוא אומר
docker compose stop           # לסגור יום
git status / git log --oneline  # איפה אני בגיט
```

## 📍 איפה אני בתכנית (18 צעדים)

✅ 1-9: תשתית + קליטה מלאה (2 ענפים ממוזגים + ci)
⏳ 10-12: המוח — decision: בדיקות, ראוטר, סוכן LLM
🔜 13-15: תשלום (saga) + תור אנושי · 16-18: UI, verify, ליטוש
🗓️ הגשה: 12.07

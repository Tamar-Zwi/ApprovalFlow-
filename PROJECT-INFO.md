# ApprovalFlow — מידע מקיף על הפרויקט

## מטרת הפרויקט
ApprovalFlow הוא פרויקט capstone למיקרו-סרביסים עם עזרה של AI, שמטרתו לנהל בקשות חיוב/הזמנת תשלום של חשבוניות, להמליץ עליהן באמצעות Agent, לאשר אוטומטית את המקרים הפשוטים, ולהעלות למבקר אנושי את המקרים המסוכנים או הלא ברורים.

המערכת נועדה להדגים:
- מיקרו-סרביסים עם גבולות ברורים
- זרימת עבודה אסינכרונית דרך Dapr pub/sub
- שימוש ב-Dapr גם עבור state, secrets ו-service invocation
- שילוב של שלב AI עם כללים דטרמיניסטיים
- מעקב מלא של כל החלטה עם correlation ID

---

## ארכיטקטורת הפרויקט

### מבנה כללי
- Root monorepo עם workspaces ל־services ו־UI
- כל שירות בנוי ב-TypeScript
- כל השירותים פועלים דרך Docker Compose עם Dapr sidecars

### שירותים קיימים
- api-gateway
  - שער חיצוני ליישום
  - מחבר בין ה-UI ל-serviceים הפנימיים
  - מטפל ב-rate limiting
  - מעביר בקשות ל-intake ו-decision

- intake
  - מקבל חשבוניות
  - בודק idempotency
  - יוצר trackingId ו-correlationId
  - שומר סטטוס inizial
  - מפרסם אירוע invoice.submitted

- decision
  - מקבל את האירוע invoice.submitted
  - מבצע בדיקות דטרמיניסטיות מקדימות
  - מפעיל LLM provider (כרגע stub) לקבלת המלצה
  - מריץ router דטרמיניסטי להחלטה סופית
  - מנהל queue של items שזקוקים לאישור אנושי

- payment
  - מקבל החלטות מאושרות via decision.approved
  - מבצע saga של budget reservation → payment execution → compensation
  - מנסה למנוע חריגות כפולות / over-spend / double payment
  - מטפל במצב של payment_failed עם release budget

- UI
  - ממשק משתמש מינימלי למילוי חשבונית, בדיקת סטטוס, צפייה בתור לאישור, וניהול של queue

---

## טכנולוגיות והכלים העיקריים

### Backend / Services
- TypeScript
- Fastify
- Dapr
- Redis
- Docker Compose
- Node.js

### Testing / Quality
- Vitest
- ESLint
- TypeScript compiler
- tsx (for running TypeScript directly)

### Infra / Ops
- Docker
- Dapr sidecars
- local secret store
- health checks

---

## מה כבר קיים בפרויקט

### 1. בסיס המונו-רפו
- package.json עם npm workspaces
- shared TypeScript config
- ESLint ו-Vitest המותקנים מראש
- CI skeleton קיים

### 2. מבנה שירותים ותיקיות
- כל שירות מתחיל עם structure בסיסי של:
  - controllers
  - repositories
  - usecases
- יש health endpoint לכל שירות

### 3. Dapr ו-Compose
- Redis פועל דרך Docker Compose
- Dapr sidecars מוגדרים לכל שירות
- state store ו-pubsub קיימים דרך Dapr components
- המערכת מוכנה להזרמת אירועים בין שירותים

### 4. לוגיקה עסקית ראשונית
- decision service כולל:
  - router דטרמיניסטי
  - validation של תגובת LLM
  - routing rules של auto_approve / human_review / reject
- payment service כולל:
  - reserve budget
  - release budget
  - payment saga logic
  - handling של payment_failed

### 5. בדיקות שכבר נכתבו
נכתבו בדיקות עבור:
- validation של תגובת LLM
- routing של החלטות לאישור אנושי או אוטומטי
- submit-review-decision flow
- payment saga / reserve budget / payment failure compensation
- unknown-department handling עם payment_failed

---

## מצב התיקיות המרכזיות

### שורש הפרויקט
- docker-compose.yml — הרצה של כל המערכת
- package.json — root scripts ו-workspaces
- policy.md — מדיניות האישור וההנחיות
- sample-invoices.json — fixtures / דוגמאות לריצת בדיקות
- docs/ — ADRs, progress log, תיעוד ארכיטקטוני
- scripts/verify.ts — סקריפט verification של journey acceptance

### services/api-gateway
- entry point חיצוני
- פרוקסי ל-intake / decision / dashboard
- rate limiting

### services/intake
- ניהול קבלת חשבוניות
- idempotency
- tracking / correlation
- publish של אירוע submit

### services/decision
- לוגיקת קבלת החלטה
- LLM provider abstraction
- router rules
- HITL queue

### services/payment
- payment orchestration
- budget reservation / compensation
- idempotency for payment processing

### UI
- UI לביצוע submit, status lookup, review queue, dashboard

---

## מה עשינו מבחינת בדיקות

### בדיקות מסביב ל-decision
- בדיקות לכשירות של תשובת Agent JSON
- בדיקות לאופן שבו router מחליט על auto_approve vs human_review vs reject
- בדיקות ל-HITL queue and review decision submission

### בדיקות מסביב ל-payment
- בדיקות happy path: budget reservation → successful payment
- בדיקות payment failure + compensation
- בדיקות duplicate event handling
- בדיקות unknown department → payment_failed בלי 500

### בדיקות שהרצנו בפועל
הפעלנו את הפקודה:
- npm test -- --runInBand services/payment/src/usecases/pay-invoice.usecase.test.ts services/payment/src/usecases/reserve-budget.usecase.test.ts

תוצאה:
- 2 קבצי מבחן עברו בהצלחה
- 10/10 מבחנים עברו

---

## מה יש לי כרגע בפרויקט — סיכום קצר

### יש לי כבר
- מבנה מיקרו-סרביסים מלא יחסית
- שלושה/ארבעה שירותים עם לוגיקת עיקרית
- Dapr + Redis + sidecars
- בדיקות איכותיות למרבית הלוגיקה העסקית
- תיעוד ADR skeletons
- CI scaffold

### עדיין חסר / לא גמור
- סיום ה-verify journeys המלאים
- יישום מלא של כל ה-acceptance journeys
- השלמת ה-UI בצורה מלאה
- OpenAPI docs מסודרים
- README מפורט ומדויק
- docs/ARCHITECTURE.md עם diagrams מלאים
- השלמת PRODUCT-DILEMMA skeleton

---

## איך לקרוא את הפרויקט נכון
אם אתה רוצה להבין את הפרויקט במהירות, התבונן בסדר הזה:
1. [docker-compose.yml](docker-compose.yml) — מבין איך כל השירותים מורצים יחד
2. [services/decision](services/decision) — מבין את הלוגיקת ההחלטה וה-AI routing
3. [services/payment](services/payment) — מבין את הסגה של תשלום ו-compensation
4. [services/intake](services/intake) — מבין את זרימת הקבלה וה-idempotency
5. [docs/ADR](docs/ADR) — מבין את ההחלטות הארגוניות והטכנולוגיות
6. [services/api-gateway](services/api-gateway) — מבין את השער החיצוני

---

## מסקנה
זהו פרויקט שמבוסס על תשתית טובה, עם שירותים נפרדים, Dapr, בדיקות, וזרימת עבודה עסקית ברורה. ברוב המקרים, אם אתה רוצה להבין “מה יש לי כאן”, כדאי להתמקד בשלושה רכיבים מרכזיים: השירותים, הזרימה בין השירותים, והבדיקות שמאמתות את הלוגיקה.

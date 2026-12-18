# MODULE_AUDIT — trip-budget

Зафіксовано реальні контракти проєкту `my-budget` (моноріпо: `api/` + `web/`) перед реалізацією модуля `src/modules/trip-budget/` (розміщено в `api/src/modules/trip-budget/`, тому далі `src` = `api/src`).

## 1. Стек і конвенції

| Пункт | Факт |
|-------|------|
| Фреймворк бекенду | Express 4.21.2, TypeScript (CommonJS, ts-node, nodemon). Порт `PORT=5001` (`api/src/server.ts`). |
| Фреймворк фронтенду | Next.js 15.2.8 (App Router), React 19.2.1, TypeScript. |
| Менеджер стану | Фронтенд: `@tanstack/react-query` + React Context (`authContext.tsx`). Бекенд: сесійні кукі (`budget_session`), `res.locals.userId`. Немає redux/zustand. |
| UI-бібліотека | Tailwind CSS v4, lucide-react, sonner, recharts, date-fns, react-hook-form. |
| CSS-підхід | Tailwind (tailwind.config.js, postcss.config.mjs). Немає css-modules/styled як основного. |
| Валідація | Бекенд: ручна (зод/yup НЕ ЗНАЙДЕНО). Фронтенд: react-hook-form. |
| Тести | НЕ ЗНАЙДЕНО (жодних *.test.*, немає jest/vitest/playwright, немає `test` скрипта в жодному package.json). У `web/node_modules` є vitest як транзитивна залежність, але не налаштовано. |
| База даних | MongoDB через Mongoose 8 (`api/src/db.ts`, `MONGODB_URL_PUBLIC` / `MONGODB_URL_LOCAL`). |
| Централізований error-handler | Так: `api/src/error.ts` — `res.status(err.status \|\| 500).json({ message: err.message })`. Помилки передаються через `next(err)`, мають поле `status`. |
| Auth-middleware | Так: `api/src/middleware/require-auth.ts` читає сесійну кукі `budget_session`, по сесії ставить `res.locals.userId = session.user_id.toString()`. Монтується у `api/src/routers/index.ts:17` після публічних роутів `/user` і `/share/travel`. Поточний користувач визначається через сесію, а не хардкодом. |
| i18n / локалізація | Фронтенд: next-intl, локалі `en`/`uk`, дефолт `uk` (`web/src/i18n/routing.ts`). Рядки у `web/messages/uk.json`, `web/messages/en.json`. Бекенд: помилки захардкожені українською (`api/src/controllers/travelcost-controller.ts` тощо). |

## 2. Реальні модели (Mongo / Mongoose)

Колекції й поля (`api/src/models/`):

**User** (`api/src/models/User.ts`, колекція `users`): `_id` (ObjectId), `name`, `email`, `password` (select: false), `image?`.

**TravelCost** (`api/src/models/TravelCost.ts`, колекція `travelcost`) — це фактична модель «подорожі/тріп»:
- `title: string` (обов'язкове, **не `name`**)
- `user_id: string` (String, не ObjectId; власник/«Я»)
- `travelers?: number`, `days?: number`, `currency?: string` (дефолт UAH)
- `total_amount?: number`, `personal_total?: number`, `total: number` (обов'язкове)
- `status?: "dream" \| "planned" \| "completed"` (дефолт `"dream"`)
- `planned_month?`, `pending_amount?`, `linked_budget_id?`
-екстра-поля вартості: `accommodationCost`, `transportCost`, `greencardCost`, `healthInsuranceCost`, `roadTaxCost`, `sightseeingCost`, `foodCost`, `activitiesCost`, `extra`
- `expenses[]` (вкладені, кожен: `id`, `title`, `category`, `amount`, `quantity?`, `is_daily?`, `days_count?`, `currency`, `split_type?`, `created_by?`, `guest_id?`, `guest_name?`, `is_published?`, `is_deleted?`, `delete_published?`, `created_at?`)
- `shared_links[]` (посилання для гостей)
- Індекси: `{ user_id: 1, title: 1 }`, `{ "shared_links.token": 1 }`

**Expenses** (`api/src/models/Expenses.ts`, колекція `Expense`): `title`, `price`, `budget_id` (ObjectId, ref Budget), `travel_id?: String`, `createdAt` (timestamps). Це бюджет-відрядок, а не тріп-витрати.

**Budget, Incomes, SavingsWallet, AuthSession** — існують, не відносяться до тріп-бюджету.

**НЕ ЗНАЙДЕНО:** модель `Trip` (як окрема), модель `Participant`, модель `Сettlement`. Учасників уTravelCost немає — лише лічильник `travelers: number`. Список учасників зі стабільними id — не існує.

## 3. Реальні API-роути

Монтуються в `api/src/index.ts:46`: `app.use("/api", requireSameOrigin, router)`. Підроутери в `api/src/routers/index.ts`.

| Ріальний префікс | Роут | Методи | Формат відповіді |
|------------------|------|--------|------------------|
| `/api/user` | `/login`, `/registration`, `/google-sync`, `/me`, `/logout`, `/getUserById/:id` | POST/GET | голий JSON (`{message}`, `toPublicUser`) |
| `/api/budget` | `/getBudget/:userId`, `/createBudget`, `/updateBudget/:budgetId` … | GET/POST/PUT/DELETE | голий JSON |
| `/api/expense` | `/getExpenses/:budgetId`, `/createExpense`, `/updateExpense/:id/:budgetId`, `/deleteExpense/:id` … | | голий JSON |
| `/api/calculation` | `/getCalculation/:id`, `/getAllCalculations`, `/createCalculation`, `/updateCalculation/:id`, `/removeCalculation/:id` | | голий JSON (масив або об'єкт, **не `{data}`**) |
| `/api/travels` | `/:id`, `/:id/events`, `/:id/expenses`, `/:id/expenses/:expenseId`, `/:id/share`, `/:id/share/:token` | | голий JSON |
| `/api/share/travel` | `/:token`, `/:token/expenses`, `/:token/publish`, `/:token/hide` | | голий JSON |
| `/api/income`, `/api/incomes`, `/api/savings` | … | | голий JSON |
| `/health` | GET | | `{ status }` |

Відповіді — **голий JSON**, а не `{data}`. Помилки — `{ message }` зі статусом `err.status || 500`.

Коди помилок, що використовуються: `400` (badRequest), `401`/`403` (auth/forbidden), `404` (notFound), `500`.

## 4. Фронтові сторінки / компоненти (для Task 2 UI)

| Призначення | Шлях файлу | Примітки |
|-------------|------------|----------|
| «Збережені подорожі» (список тріпів) | `web/src/app/[locale]/trips/page.tsx` → `web/src/components/travels/TravelsList.tsx` | Використовує `useTripsQuery`, `ICalculationInfo[]`, статус `dream/planned/completed`. |
| Картка подорожі (меню дій) | `web/src/components/travels/list/TravelCard.tsx` | Пропси: `trip: ICalculationInfo`, `locale`, `isCompared`, хендлери статусу/видалення/порівняння. |
| Деталі подорожі | `web/src/app/[locale]/travels/[id]/page.tsx` (não існує — є `[id]` папка), компонент `web/src/components/travels/TravelDetail.tsx` | Пропс `tripId`, dùng `getTravelById`, `ITravelCalculation`. |
| «Розрахувати бюджет подорожі» (калькулятор / нова подорож) | `web/src/app/[locale]/calculator/page.tsx` → `web/src/components/travelCalculator/TravelCalculator.tsx` | |
| Кнопка «Курси валют» | `web/src/components/calculator/CurrencyRatesPopover.tsx` | Відкриває поповер з курсами EUR/USD/PLN (₴), оновлення через NBU. |
| API-клієнт фронтенду | `web/src/utils/api.ts` (axios, `baseURL: "/api"`, `withCredentials: true`) | Функції: `saveTravel`, `getTravelById`, `getList`, `addTravelExpense`, `updateTravelExpense`, `deleteTravelExpense`, `createTravelShareLink`, `getSharedTravel` тощо. |
| Хуки | `web/src/hooks/useTripsQuery.ts`, `useTravelEvents.ts`, `useAuthContext.ts` | |
| Типи фронтенду | `web/src/types/types.ts` (`ITravelCosts`, `ITravelExpense`, `ICalculationInfo`, `TravelStatus`, `TravelShareAccess`) | |

Важливо: UI ще не існує дляparticipants/settlements/balances — це буде Task 2.

## 5. Валюти й курси

- Довідник валют: `["UAH", "EUR", "USD", "PLN"]` (`api/src/services/travel-share-service.ts:29`, `api/src/utils/travel-expense.ts:90`, `web/src/components/travelCalculator/currency.ts:3`).
- Дефолтні курси (клієнт, localStorage `my-budget:travel-rates`): `UAH: 1, EUR: 46.2, USD: 42.5, PLN: 10.6` (`web/src/components/travelCalculator/currency.ts:14`).
- Клієнтський endsursc курсів: Next.js route `web/src/app/api/currency-rates/route.ts` (`GET /api/currency-rates`) бере дані з НБУ (`bank.gov.ua`).
- **Бекенд (Express) — рішення (б):** додано `GET /api/trip-budget/rates` у роутері модуля, який проксює НБУ (конве підписа на веб-роут) та повертає `{ rates, source: "NBU", fetchedAt }`. З빈на `deps.baseCurrencyRates` у `api/src/index.ts` fetching NBU сервер-сайд з таймаутом 8 сек і fallback на дефолти `{UAH: 1}` в разі недоступності НБУ. Заглушки курси більше не використовуються.
- Конвертація на клієнті: `web/src/components/travelCalculator/currency.ts` — `convert(amount, from, to, rates)`.
- Внутрішній `calc.convertToBase(amount, fromCurrency, toCurrency, rates)` використовує курси з `deps.baseCurrencyRates`.

## 6. Де зберігаються витрати тріпу модуля (одне джерело правди)

Витрати тріпу модуля зберігаються у **вкладеному масиві `TravelCost.expenses[]`** (існуюча схема `api/src/models/TravelCost.ts`), а не в новій колекції `trip_budget_expenses`. Це deliberate: у проєкті вже є функції `addTravelExpense` / `updateTravelExpense` / `deleteTravelExpense` у `web/src/utils/api.ts`, які роблять з `TravelCost.expenses[]`. Модуль розширює ті ж вкладені документи полями `splitMode`, `shares`, `amountBase`, `paidBy` (всі опційні). Третєй сутності не створюється, конфлікту з існуючими API не виникає, одне джерело правди — `TravelCost.expenses[]`.

## 7. Статуси подорожі

Реальні значення: `"dream" \| "planned" \| "completed"` (enum у схемі TravelCost, дефолт `"dream"`). Локалізовані в i18n: Мрія / Заплановано / Завершено. Значення в базі — англійською.

## 8. GET /trips/:id — приклад JSON-відповіді і fallback participants

Відповідь — голий JSON (згідно з конвенцією проєкту), розширена полями `balances` і `settlements`:

```json
{
  "_id": "64f...",
  "title": "Закопане",
  "user_id": "64f...",
  "currency": "UAH",
  "travelers": 3,
  "status": "dream",
  "total": 3400,
  "participants": [
    { "id": "a1", "name": "Я" },
    { "id": "a2", "name": "Алина" },
    { "id": "a3", "name": "Лена" }
  ],
  "expenses": [...],
  "balances": [
    { "participantId": "a1", "name": "Я", "paidTotal": 3000, "totalShare": 1000, "net": 2000 },
    { "participantId": "a2", "name": "Алина", "paidTotal": 400, "totalShare": 1000, "net": -600 },
    { "participantId": "a3", "name": "Лена", "paidTotal": 0, "totalShare": 1400, "net": -1400 }
  ],
  "settlements": [
    { "fromParticipantId": "a3", "toParticipantId": "a1", "amount": 1400 },
    { "fromParticipantId": "a2", "toParticipantId": "a1", "amount": 600 }
  ]
}
```

- Поле `participants` відповідає структурі `ITravelCosts.participants` / `ITravelCalculation`, тому `TravelDetail.tsx` не зламається (додаткові поля `balances`/`settlements` не перекривають існуючі).
- Якщо в старому документі `participants` відсутній, а є лише `travelers: 3` — повертається **порожній масив `[]`** (ніки "Учасник 1..3" не генеруються). Це бережніше до старих даних; UI (Task 2) самостійно предложить додати учасників.
- `balances`/`settlements` обчислюються через `lib/calc` на льоту з поточних курсів.

## 9. Тестування та mongodb-memory-server

- `mongodb-memory-server` додано лише у `devDependencies` (`api/package.json`), тому **не тягнеться в прод** (`npm install --production` не включає devDependencies).
- Інтеграційні тести роутера огорнуті `describe.skipIf(process.env.RUN_INTEGRATION_TESTS !== "true")`, тому `npm test` проходить без мережі і без завантаження бінарника MongoDB (інтеграція пропускається). Щоб запустити їх локально: `RUN_INTEGRATION_TESTS=true npm test`.

## 10. Ідентифікатори та учасники

- `_id`: Mongo ObjectId. Фронтенд користується рядковим `id`/`_id` (`String(item._id)`).
- `user_id` у TravelCost — `String` (ObjectId.toString()). Власник/«Я» = `res.locals.userId` (сесія).
- Учасники: **НЕ ЗНАЙДЕНО** — лише `travelers: number`. Немає масиву імен, немає окремої колекції. Рішення: додати `participants: [{ id, name }]` у TravelCost (з uuid id), новим参加м генерувати id.

## 11. Мови / локалізація

next-intl (`en`, `uk`, дефолт `uk`). Бекенд-повідомлення захардкожені українською. Нова модульна валідація — англійською (переносний модуль), а error-handler проєкту віддає `err.message` як є.

## 12. Дефолтні рішення (зафіксовано, оскільки подтвердження не потрібне — розбіжності браковані)

- Наявні моделі не ламаються: нові поля (`participants`, `splitMode`, `shares`, `amountBase`, `paidBy`) додаються як опційні; старі документи читаються через адаптер з fallback.
- Учасники — новий масив із uuid id; старі дані (лічильник `travelers`) не ломлються.
- Нові роути монтуються під `/api/trip-budget` (префікс не зайнятий).
- Формат відповіді — голий JSON, як у проєкту.
- Помилки — через наявний `errorHandler` (коди 400/404/409).
- Валюти — `["UAH","EUR","USD","PLN"]`; курси передаються через `deps.baseCurrencyRates` (сховище курсів на бекенді — на потім).
- Тестовий раннер — відсутній; додано vitest до `api` (інтеграція на реальній Mongo через `mongodb-memory-server` або тестову БД).

## 13. Таблиця розбіжностей і рішень

| № | Розбіжність (реальний проєкт) | Рішення (адаптація модуля) |
|---|-------------------------------|----------------------------|
| 1 | Модель тріпу — `TravelCost`, поле `title` (не `name`), `days` (не `durationDays`), `user_id` — `String`, не ObjectId. | Внутрішні типи модуля нормалізовані; адаптер перекладає `title↔name`, `days↔durationDays`, `user_id` на `ownerId`. Поля додані як опційні; старі документи читаються через адаптер. |
| 2 | Учасників як окремої сутності немає — лише `travelers: number`. | Додати `participants: [{ id, name }]` до схеми TravelCost (опційно). id генерувати uuid для нових; старі документи не ломлються (адаптер fallback). |
| 3 | Немає моделі `Settlement` / `Participant`. | Створити модель `TripBudgetSettlement` (колекція `trip_budget_settlements`) через `deps.mongoose.model`; `Participant` — вкладені документи у `Trip`. |
| 4 | Префікс `/api/trip-budget` вільний; існуючі префікси: `/api/budget`, `/api/calculation`, `/api/travels`, `/api/expense`, `/api/user`, `/api/share/travel`. | Монтувати новий роутер під `/api/trip-budget` (конфліктів немає). |
| 5 | Формат відповіді — голий JSON, не `{data}`. | Модуль віддає голий JSON (впроваджено в роутері). |
| 6 | Auth є (сесійна кукі `budget_session`, `requireAuth`, `res.locals.userId`). | Використовувати `deps.auth.getCurrentUser` / `res.locals.userId`; `isOwner` = `trip.user_id === currentUserId`. |
| 7 | Валідації (zod/yup) на бекенді немає. | Додати `zod` локально у модуль, не чіпаючи корінь проєкту. |
| 8 | Тестового раннера немає. | Додати `vitest` до `api` (скрипт `test`); unit-тести `calc.ts` + інтеграція роутера на реальній Mongo. |
| 9 | Курси валют на бекенді не схombre; довідник `["UAH","EUR","USD","PLN"]` є. | `convertToBase` використовує `deps.baseCurrencyRates`; довідник валют модуля — `["UAH","EUR","USD","PLN"]`. |
| 10 | Статуси `dream/planned/completed` (EN enum), локалізовано в i18n. | Модуль використовує ті ж значення (`TripStatus`), адаптер передає їх без змін. |
| 11 | i18n лише фронтенд; бекенд-помилки українською. | error-handler проєкту віддає `err.message` як є; модульна валідація — англійською (переносний модуль). |


## 14. Як витягнути модуль в інший проєкт

Залежності: `express`, `mongoose`, `zod` (локально у модуль), `crypto` (node).
Env: `NEXT_PUBLIC_API_URL` (базовий URL API для клієнта), `MONGODB_URL` (mongoose), сесійний механізм auth.
Як монтувати роутер:
```ts
import { createTripBudgetModule } from "./modules/trip-budget";
const module = createTripBudgetModule({ mongoose, models: { Trip: TravelCostModel }, auth: { getCurrentUser }, baseCurrencyRates });
app.use("/api/trip-budget", module.router);
```
Як підключити модели: передати існуючі Mongoose-моделі через `deps.models.Trip` / `deps.models.Expense`; `Settlement` модуль створить сам через `deps.mongoose.model` (колекція `trip_budget_settlements`), якщо не передана.
Як використовувати клієнт: `module.client.listTrips(baseUrl)` тощо — чисті `fetch` функції, без прив'язки до проєкту.

# Meal Planner

Веб-приложение для генерации персонального плана питания и списка покупок с поиском продуктов в Пятёрочке.

## Что делает

- Принимает параметры пользователя: суточные калории, БЖУ, количество дней, время готовки, предпочтения и аллергии
- Генерирует план питания через AI (OpenRouter) с разбивкой по дням: завтрак, обед, ужин, перекусы
- Показывает КБЖУ для каждого блюда и дня
- Позволяет отклонить план с комментарием и перегенерировать
- После подтверждения формирует список покупок с агрегированными ингредиентами
- К каждому продукту прикрепляет ссылки на поиск в Google и Яндексе (доставка Пятёрочка)
- Генерирует PDF с полным планом питания и списком покупок с кликабельными ссылками

## Стек

**Frontend**
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS

**Backend**
- Node.js + Express
- TypeScript
- better-sqlite3 (SQLite)
- PDFKit
- OpenRouter API (модель настраивается через env)

**Инфраструктура**
- PM2 (управление процессами)
- Nginx (опционально, как reverse proxy)

---

## Быстрый старт

### Без Docker

> Требования: Node.js 18+

```bash
# 1. Клонировать репозиторий
git clone https://github.com/your-username/meal-planner.git
cd meal-planner

# 2. Создать .env файл
cp .env.example .env
# Вписать свой OPENROUTER_API_KEY в .env

# 3. Установить зависимости и собрать
cd backend && npm install && npm run build
cd ../frontend && npm install && npm run build

# 4. Запустить
cd ../backend && node dist/backend/server.js &
cd ../frontend && npm start
```

Открыть: http://localhost:3000

### Запуск через Docker

```bash
cp .env.example .env
# Вписать OPENROUTER_API_KEY в .env

docker-compose up -d --build
```

Открыть: http://localhost:3000

---

## Переменные окружения

| Переменная | Обязательная | По умолчанию | Описание |
|---|---|---|---|
| `OPENROUTER_API_KEY` | ✅ | — | API-ключ OpenRouter |
| `OPENROUTER_MODEL` | | `openai/gpt-4o-mini` | Модель AI для генерации планов |
| `PORT` | | `4000` | Порт бэкенда |
| `NODE_ENV` | | `development` | Окружение (`production` / `development`) |
| `DATABASE_PATH` | | `./database/meal_planner.db` | Путь к SQLite базе данных |
| `CORS_ORIGIN` | | `http://localhost:3000` | Разрешённый origin для CORS |
| `BACKEND_URL` | | `http://localhost:4000` | URL бэкенда (используется Next.js для проксирования) |

---

## Структура файлов

```
meal-planner/
├── config/
│   ├── env.ts                  # Конфигурация окружения
│   └── openrouter.ts           # Настройки OpenRouter API
│
├── types/
│   ├── mealPlan.ts             # Типы: MealPlan, Day, Meal, Ingredient
│   ├── ingredients.ts          # Тип: AggregatedIngredient
│   └── session.ts              # Типы: Session, UserParams
│
├── database/
│   ├── db.ts                   # Инициализация SQLite
│   └── schema.sql              # Схема БД (sessions, meal_plans, ingredients)
│
├── backend/
│   ├── server.ts               # Express-сервер, регистрация роутов
│   ├── routes/
│   │   ├── generateMealPlan.ts # POST /api/generate — генерация плана
│   │   ├── regenerateMealPlan.ts # POST /api/regenerate — перегенерация с фидбэком
│   │   ├── confirmMealPlan.ts  # POST /api/confirm — подтверждение + список покупок
│   │   ├── downloadPdf.ts      # GET /api/pdf/:sessionId — скачать PDF
│   │   └── searchProducts.ts   # POST /api/search/:sessionId
│   ├── services/
│   │   ├── ai/
│   │   │   ├── mealPlanner.ts      # Генерация плана через OpenRouter
│   │   │   └── regeneratePlan.ts   # Перегенерация с учётом фидбэка
│   │   ├── ingredients/
│   │   │   ├── ingredientExtractor.ts   # Извлечение ингредиентов из плана
│   │   │   └── ingredientAggregator.ts  # Агрегация по названию (суммирование веса)
│   │   ├── sessions/
│   │   │   └── sessionService.ts   # CRUD для сессий, планов, ингредиентов
│   │   └── pdf/
│   │       └── pdfGenerator.ts     # Генерация PDF с планом и списком покупок
│   ├── prompts/
│   │   └── mealPlanPrompts.ts  # Промпты для AI (system + user)
│   └── utils/
│       ├── logger.ts           # Логгер
│       └── textCleaner.ts      # Очистка JSON из ответа AI
│
└── frontend/
    ├── app/
    │   ├── page.tsx            # Главная страница (стейт-машина: form → plan → shopping)
    │   ├── layout.tsx          # Корневой layout
    │   ├── globals.css         # Глобальные стили
    │   └── api/[...path]/
    │       └── route.ts        # Прокси всех /api/* запросов на бэкенд
    ├── components/
    │   ├── MealForm.tsx         # Форма параметров питания
    │   ├── MealPlanTable.tsx    # Отображение плана по дням и приёмам пищи
    │   ├── ConfirmButtons.tsx   # Кнопки подтверждения / отклонения плана
    │   └── ShoppingLinksTable.tsx # Список покупок с аккордеоном плана и карточками
    ├── lib/
    │   └── api.ts              # Функции для обращения к API
    └── tailwind.config.ts      # Tailwind: цвета primary (#16a34a)
```

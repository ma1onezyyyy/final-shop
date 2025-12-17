# Final Shop

Интернет-магазин с админ-панелью, корзиной покупок и чатом техподдержки.

## Быстрый старт

### Запуск через Docker

```bash
docker-compose up
```

После запуска:
- Frontend: http://localhost:3000
- GraphQL API: http://localhost:4000/graphql

### Заполнение базы данных

```bash
docker-compose exec server npm run seed
```

Тестовые аккаунты:
- Админ: `admin@shop.com` / `admin123`
- Клиент: `customer1@shop.com` / `customer123`

## Технологии

**Backend:**
- Node.js + Express
- MongoDB + Mongoose
- GraphQL (Apollo Server)
- TypeScript
- JWT для аутентификации

**Frontend:**
- Next.js 15 (App Router)
- React + TypeScript
- TailwindCSS
- Apollo Client
- Zustand для состояния

## Модели данных

- **User** - пользователи (ADMIN/CUSTOMER)
- **Product** - товары
- **Order** - заказы
- **Message** - сообщения чата

## GraphQL API

**Queries:** me, users, products, product, orders, order, messages

**Mutations:** register, login, createProduct, updateProduct, softDeleteProduct, createOrder, sendMessage

**Subscriptions:** messageAdded (real-time чат)

## Локальная разработка

### С Docker

```bash
docker-compose up
docker-compose down
```

### Без Docker

**Backend:**
```bash
cd server
npm install
npm run dev
```

**Frontend:**
```bash
cd client
npm install
npm run dev
```

**MongoDB:**
```bash
brew install mongodb-community@7
brew services start mongodb-community@7
```

## Тестирование

```bash
cd server
npm test
```

Есть unit тесты для резолверов и интеграционные тесты.

## Real-time чат

Чат техподдержки работает через GraphQL Subscriptions. Чтобы проверить:

1. Запустите проект
2. Откройте два браузера
3. Войдите как клиент в одном и как админ в другом
4. Перейдите на `/support` в обоих
5. Отправьте сообщение - оно появится моментально в обоих окнах

## Переменные окружения

**server/.env:**
```
MONGO_URI=mongodb://localhost:27017/final_shop
JWT_SECRET=your-secret-key
PORT=4000
```

**client/.env.local:**
```
NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/graphql
NEXT_PUBLIC_WS_URL=ws://localhost:4000/graphql
```

## Скрипты

**Backend:**
- `npm run dev` - разработка
- `npm run build` - сборка
- `npm test` - тесты
- `npm run seed` - заполнение БД

**Frontend:**
- `npm run dev` - разработка
- `npm run build` - сборка

## Решение проблем

Если порт занят:
```bash
lsof -i :3000
kill -9 <PID>
```

Если MongoDB не запускается:
```bash
brew services restart mongodb-community@7
```

## Лицензия

MIT

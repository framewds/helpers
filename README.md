# HELPER HUB

Портал контроля следящих за хелперами (React 18 + Vite + Tailwind CSS v4 + Express SPA Server для Railway).

## Деплой через GitHub на Railway

1. Загрузите все файлы из этого репозитория в новый GitHub-репозиторий.
2. В панели [Railway](https://railway.app/) нажмите **New Project** -> **Deploy from GitHub repo** и выберите созданный репозиторий.
3. Railway автоматически применит настройки из `railway.json`:
   - Сборка: `npm install && npm run build`
   - Запуск: `npm start` (сервер на `process.env.PORT`)
4. В настройках сервиса Railway перейдите в **Settings -> Networking -> Generate Domain**, чтобы получить публичную ссылку.

## Локальный запуск

```bash
npm install
npm run dev
```

## Продакшн-сборка и запуск

```bash
npm run build
npm start
```

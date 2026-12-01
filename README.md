# HELPER HUB

Портал контроля следящих за хелперами (React 18 + Vite + Tailwind CSS v4 + Express SPA Server).

## Деплой через GitHub на Railway

1. Загрузите все файлы в репозиторий GitHub.
2. В Railway нажмите **New Project** -> **Deploy from GitHub repo** и выберите репозиторий.
3. Railway автоматически соберёт (`npm install && npm run build`) и запустит (`npm start`) проект.
4. В **Settings -> Networking -> Generate Domain** получите публичную ссылку.

## Чтобы база не пропадала при обновлении сайта (ВАЖНО)

База теперь хранится на сервере в `state.json`, а не только в браузере.
На Railway файлы кода пересоздаются при каждом деплое, поэтому нужен том:

1. Railway -> ваш сервис -> **Settings -> Volumes -> New Volume**.
2. **Mount Path:** `/data`
3. Всё. Сервер сам пишет в `/data/state.json` и держит ежедневные копии (14 штук) в `/data/backups`.
   Другой путь можно задать переменной `DATA_DIR`.

Резервная копия руками: кнопка «Экспорт» в сайте или `GET /api/export`.
Восстановление: «Импорт базы (JSON)» в сайте.

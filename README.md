# Веб-сервис мониторинга продаж для E-commerce

Курсовая работа по дисциплине «WEB-дизайн» (ПГУ им. Т.Г. Шевченко, экономический факультет, кафедра бизнес-информатики и математических методов в экономике).

## Цель

Многостраничный статический веб-сервис для анализа продаж, сроков доставки, работы продавцов и отзывов покупателей бразильского маркетплейса Olist за 20 полных месяцев (январь 2017 — август 2018 года). Итоговые показатели по окну: `96 203` доставленных заказа, выручка `13 179,8 тыс. R$` (средний чек `137,00 R$`), доля просрочек `6,79 %`, средняя оценка `4,16`. В разделе «Продажи» встроен калькулятор прогноза выручки с выбором базового периода и ожидаемого процента роста.

## Демо

GitHub Pages: https://vitalikshoika000-cmd.github.io/kurcovaya_web-design-/

## Локальный запуск

Данные из `data/*.json` загружаются через `fetch()`, поэтому при открытии `index.html` двойным кликом как локального файла графики и таблицы не загрузятся из-за ограничений браузера. Для работы локально поднимите любой HTTP-сервер в корне репозитория:

```bash
python -m http.server 8000
```

Либо через Node.js:

```bash
npx serve .
```

Также подойдёт расширение **Live Server** в VS Code. После запуска откройте в браузере `http://localhost:8000`.

## Скриншоты

![Главная страница](docs/screenshots/index.jpg)
*Главная страница: итоговые показатели, карточки находок и переход к разделам*

![Продажи по месяцам](docs/screenshots/sales.jpg)
*Раздел «Продажи»: фильтры периода и динамика выручки за 20 месяцев*

![Доставка и логистика](docs/screenshots/logistics.png)
*Раздел «Доставка»: сравнение просрочек и сроков по штатам Бразилии*

![Каталог продавцов](docs/screenshots/sellers.png)
*Раздел «Продавцы»: пагинация и таблица показателей магазинов*

![Отзывы покупателей](docs/screenshots/reviews.jpg)
*Раздел «Отзывы»: фильтрация комментариев по оценке, просрочке и наличию русского перевода*

## Датасет

Brazilian E-Commerce Public Dataset by Olist: https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce

Лицензия набора: CC BY-NC-SA 4.0 (Attribution-NonCommercial-ShareAlike). Файлы в `data/` получены из этого набора агрегацией и выборкой и распространяются на тех же условиях. Работа учебная и некоммерческая.

## Стек

- HTML5 (семантическая разметка, ARIA для модальных окон и фильтров)
- CSS3 (Nested БЭМ, CSS-переменные, адаптивная сетка 320 / 768 / 1280 px)
- JavaScript (без фреймворков, Fetch API для загрузки JSON, `localStorage` для сохранения фильтров)
- Chart.js 4.6.3 (подключён локально в `js/vendor/chart.umd.min.js`)
- Python / Google Colab для подготовки агрегированных JSON из исходных CSV

## Структура репозитория

- `index.html`, `sales.html`, `logistics.html`, `sellers.html`, `seller.html`, `reviews.html`, `about.html` — семь страниц сервиса
- `css/` — точка входа `style.css` (только `@import`), `variables.css` и `base.css`
- `blocks/` — стили 16 БЭМ-блоков (`elements/`, `modifiers/`)
- `js/` — восемь клиентских модулей (`utils.js`, `modal.js` и скрипты страниц) + `vendor/chart.umd.min.js`
- `data/` — пять агрегированных JSON-файлов (`monthly.json`, `categories.json`, `delivery-states.json`, `sellers.json`, `reviews.json`)
- `images/` — оптимизированные фото в WebP (640/1280 и 400/800 px), две векторные SVG-схемы и `favicon.svg`
- `notebooks/` — блокнот подготовки данных `olist_data_preparation.ipynb`
- `docs/` — схема данных, формулы показателей, описание подготовки данных, скриншоты (`docs/screenshots/`) и 21 каркасный макет страниц (`docs/wireframes/`)

## Подготовка данных

Исходные CSV-файлы в репозиторий не загружаются. Вся обработка воспроизводится в Google Colab:

- Блокнот: https://colab.research.google.com/github/vitalikshoika000-cmd/kurcovaya_web-design-/blob/main/notebooks/olist_data_preparation.ipynb

Основные шаги обработки (подробно в `docs/data-preparation.md`):
1. Загрузка 8 таблиц набора Olist (`olist_geolocation_dataset.csv` не используется).
2. Фильтрация окна данных: январь 2017 — август 2018 (20 месяцев, порог >= 500 заказов в месяц; 99 092 заказа из 99 441).
3. Отбор только доставленных заказов (`delivered`) с заполненными датами доставки — 96 203 заказа.
4. Агрегация позиций и отзывов до уровня одного заказа без дублирования строк.
5. Формирование 5 JSON-файлов в `data/`: 20 месяцев, 74 категории, 27 штатов, 625 продавцов (порог >= 30 заказов из 2 945) и 50 очищенных от личных данных комментариев (15 из них с переводом на русский).

## Формулы показателей

Подробная таблица расчётов хранится в `docs/formulas.md`. Все денежные суммы указаны в бразильских реалах (`R$`).

| Показатель | Расчёт |
|---|---|
| Число заказов | Число уникальных доставленных `order_id` в окне данных |
| Выручка | Сумма цен товаров (`price`) без учёта стоимости доставки (`INCLUDE_FREIGHT = False`) |
| Средний чек | Выручка / число заказов |
| Срок доставки (дни) | Фактическая дата доставки клиенту − дата покупки |
| Просрочка | Фактическая дата доставки позже ожидаемой минимум на 1 календарный день |
| Доля просрочек (%) | Просроченные заказы / все учитываемые заказы × 100 |
| Средняя оценка | Среднее значение `review_score` (берётся последний отзыв по заказу) |

## Лицензии

- Код и собственные векторные схемы: MIT (файл `LICENSE`).
- Агрегированные данные в `data/`: CC BY-NC-SA 4.0 (как у исходного набора Olist).
- Шрифты Montserrat и Roboto: SIL Open Font License 1.1 (Google Fonts).
- Библиотека Chart.js: MIT.

## Источники изображений

Полная таблица с размерами и `alt`-описаниями ведётся в `images/README.md`.

| Файл | Страница | Автор | Лицензия |
|---|---|---|---|
| `hero-warehouse-*.webp` | `index.html` | Tiger Lily (Pexels) | Pexels License |
| `findings-delivery-*.webp` | `index.html` | Kampus Production (Pexels) | Pexels License |
| `cta-packing-*.webp` | `index.html` | Tima Miroshnichenko (Pexels) | Pexels License |
| `sales-season-*.webp` | `sales.html` | George Dolgikh (Pexels) | Pexels License |
| `logistics-truck-*.webp` | `logistics.html` | Tima Miroshnichenko (Pexels) | Pexels License |
| `sellers-packing-*.webp` | `sellers.html`, `seller.html` | Kampus Production (Pexels) | Pexels License |
| `reviews-unboxing-*.webp` | `reviews.html` | kaboompics (Pexels) | Pexels License |
| `about-analytics-*.webp` | `about.html` | Kampus Production (Pexels) | Pexels License |
| `marketplace-flow.svg`, `olist-schema.svg`, `favicon.svg` | `index.html`, `about.html`, все страницы | Автор проекта | MIT |

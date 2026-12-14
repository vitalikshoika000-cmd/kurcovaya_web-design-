# blocks/: стили блоков (Nested БЭМ)

Каждый блок лежит в своей папке. Внутри отдельные папки для элементов и модификаторов.

```
blocks/
└── header/
    ├── header.css                      блок
    ├── elements/
    │   └── header__nav.css             элемент: блок__элемент
    └── modifiers/
        └── header__nav--open.css       модификатор: блок__элемент--модификатор
```

Правила:
- имя класса строится как `block__element--modifier`;
- один файл отвечает за один блок, элемент или модификатор;
- новый файл подключается одной строкой `@import` в `css/style.css`;
- цвета и отступы берутся только из переменных `css/variables.css`;
- стили пишутся mobile-first: база под 320 px, затем `min-width: 768px` и `min-width: 1280px`.

## Готовые блоки

| Блок | Назначение | Элементы | Модификаторы |
|---|---|---|---|
| `container` | Центровка содержимого по `--container-width` и боковые отступы | — | — |
| `header` | Светлая шапка с логотипом, skip-ссылкой и меню без JS (3 колонки на 320 px, строка с 768 px) | `header__skip`, `header__inner`, `header__logo`, `header__nav`, `header__list`, `header__link` | `header__link--active` |
| `footer` | Тёмный подвал с источником датасета Olist, лицензией и ссылкой на «О данных» | `footer__text`, `footer__link` | — |
| `button` | Кнопка или ссылка-действие (минимальная высота 44 px) | — | `button--secondary` |
| `card` | Белая карточка показателя, находки или комментария | `card__title`, `card__value`, `card__text`, `card__badge`, `card__link`, `card__quote`, `card__meta` | `card--accent` |
| `modal` | Оверлей и диалог модального окна (по умолчанию скрыт атрибутом `hidden`) | `modal__dialog`, `modal__title`, `modal__close` | `modal--open` |
| `section` | Вертикальные отступы секции и шапка раздела | `section__header`, `section__title`, `section__lead`, `section__media`, `section__intro` | `section--surface` |
| `grid` | Адаптивная сетка для карточек и двухколоночных секций | — | `grid--kpi`, `grid--three`, `grid--split`, `grid--split-lg` |
| `hero` | Первый экран страницы с заголовком, лидом, ключевой цифрой, действиями и иллюстрацией | `hero__inner`, `hero__title`, `hero__lead`, `hero__text`, `hero__stat`, `hero__stat-value`, `hero__stat-label`, `hero__actions`, `hero__image` | — |
| `cta` | Завершающий блок перехода к следующему разделу | `cta__box`, `cta__title`, `cta__text`, `cta__image` | `cta__box--single` |
| `toolbar` | Панель фильтров, сортировки и селектов перед таблицами и графиками | `toolbar__field`, `toolbar__label`, `toolbar__control`, `toolbar__check`, `toolbar__meta` | — |
| `chart-box` | Контейнер графика Chart.js со статусом, горизонтальной прокруткой, динамической подписью и выводом | `chart-box__status`, `chart-box__scroll`, `chart-box__canvas-wrap`, `chart-box__dynamic`, `chart-box__note` | — |
| `callout` | Методологическая врезка (как считалась выручка, что считать просрочкой, скрытые продавцы) | `callout__title`, `callout__text` | `callout__text--summary` |
| `data-table` | Семантическая таблица продавцов: карточки на 320 px и таблица с 768 px | `data-table__head`, `data-table__body`, `data-table__row`, `data-table__header-cell`, `data-table__cell`, `data-table__code`, `data-table__actions` | — |
| `pagination` | Панель постраничной навигации с информацией о странице и кнопками | `pagination__info`, `pagination__controls` | — |
| `glossary` | Сетка терминов предметной области в две колонки на широких экранах | `glossary__item`, `glossary__term`, `glossary__def` | — |

### Образцы разметки

**Шапка (`header` + `container`):**

```html
<header class="header">
  <a class="header__skip" href="#main">Перейти к содержанию</a>
  <div class="header__inner container">
    <a class="header__logo" href="index.html">Olist Мониторинг</a>
    <nav class="header__nav" aria-label="Основное меню">
      <ul class="header__list">
        <li><a class="header__link header__link--active" href="index.html" aria-current="page">Главная</a></li>
        <li><a class="header__link" href="sales.html">Продажи</a></li>
        <li><a class="header__link" href="logistics.html">Доставка</a></li>
        <li><a class="header__link" href="sellers.html">Продавцы</a></li>
        <li><a class="header__link" href="reviews.html">Отзывы</a></li>
        <li><a class="header__link" href="about.html">О данных</a></li>
      </ul>
    </nav>
  </div>
</header>
```

**Подвал (`footer`):**

```html
<footer class="footer">
  <div class="container">
    <p class="footer__text">
      Данные: <a class="footer__link" href="https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce">Brazilian E-Commerce Public Dataset by Olist (Kaggle)</a>,
      лицензия <a class="footer__link" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.
    </p>
    <p class="footer__text">
      <a class="footer__link" href="about.html">О данных и источниках</a>
    </p>
  </div>
</footer>
```

**Кнопки (`button`):**

```html
<a class="button" href="sales.html">Перейти к продажам</a>
<button class="button button--secondary" type="button">Расшифровка показателя</button>
```

**Карточка (`card`):**

```html
<article class="card card--accent">
  <h3 class="card__title">Доля просрочек</h3>
  <p class="card__value">6,79 %</p>
  <p class="card__text">Доставка позже ожидаемой даты на один день и больше.</p>
</article>
```

**Модальное окно (`modal`):**

```html
<div class="modal" id="modal-metric" role="dialog" aria-modal="true" aria-labelledby="modal-metric-title" hidden>
  <div class="modal__dialog">
    <h2 class="modal__title" id="modal-metric-title">Расшифровка показателя</h2>
    <button class="modal__close" type="button" aria-label="Закрыть окно">×</button>
    <p>Текст пояснения и формула расчёта.</p>
  </div>
</div>
```

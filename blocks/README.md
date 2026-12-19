# blocks/: стили блоков (Nested БЭМ)

Каждый блок лежит в своей папке, внутри — подпапки для элементов и модификаторов:

```text
blocks/
└── header/
    ├── header.css
    ├── elements/
    │   └── header__link.css
    └── modifiers/
        └── header__link--active.css
```

Новые файлы подключаются через `@import` в `css/style.css`. Цвета, шрифты и отступы задаются переменными из `css/variables.css`, медиазапросы строятся mobile-first (`320` → `768` → `1280 px`).

Всего в папке 16 блоков: `container`, `header`, `footer`, `button`, `card`, `modal`, `section`, `grid`, `hero`, `cta`, `toolbar`, `chart-box`, `callout`, `data-table`, `pagination`, `glossary`.

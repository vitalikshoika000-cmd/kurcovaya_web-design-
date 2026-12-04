# Схема набора Olist: 9 таблиц и связи

Названия таблиц и столбцов записаны по описанию набора на Kaggle и памяти автора. **Нужно проверить**: при загрузке в Google Colab вывести `df.columns` для каждой таблицы и сверить с этим списком.

| Таблица (файл) | Уровень строки | Ключевые столбцы | Роль в проекте |
|---|---|---|---|
| `olist_orders_dataset` | один заказ | `order_id`, `customer_id`, `order_status`, даты покупки и доставки, ожидаемая дата доставки | основа: число заказов, период, просрочка |
| `olist_order_items_dataset` | позиция заказа | `order_id`, `order_item_id`, `product_id`, `seller_id`, `price`, `freight_value` | выручка, связь заказа с товаром и продавцом |
| `olist_order_payments_dataset` | платёж по заказу | `order_id`, `payment_sequential`, `payment_type`, `payment_value` | способ оплаты, проверка сумм |
| `olist_order_reviews_dataset` | отзыв | `review_id`, `order_id`, `review_score`, `review_comment_message` | оценка, выборка комментариев |
| `olist_customers_dataset` | клиент в заказе | `customer_id`, `customer_unique_id`, `customer_state` | штат клиента для доставки |
| `olist_sellers_dataset` | продавец | `seller_id`, `seller_state` | каталог продавцов |
| `olist_products_dataset` | товар | `product_id`, `product_category_name` | категории |
| `product_category_name_translation` | категория | `product_category_name`, `product_category_name_english` | перевод названий категорий |
| `olist_geolocation_dataset` | точка по почтовому префиксу | префикс индекса, широта, долгота, город, штат | в проекте, вероятно, не используется (решить на Этапе 2) |

## Связи

- `orders.order_id` → `order_items.order_id`, `order_payments.order_id`, `order_reviews.order_id` (один заказ ко многим строкам).
- `orders.customer_id` → `customers.customer_id`.
- `order_items.product_id` → `products.product_id`.
- `order_items.seller_id` → `sellers.seller_id`.
- `products.product_category_name` → `product_category_name_translation.product_category_name`.

## Что учесть при объединении

В одном заказе может быть несколько позиций, платежей и отзывов. Прямое соединение размножает строки и завышает выручку. Поэтому позиции, платежи и отзывы сначала агрегируются до уровня заказа, и только потом объединяются с заказами, клиентами и продавцами.

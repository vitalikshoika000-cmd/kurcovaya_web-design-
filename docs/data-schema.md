# Схема набора Olist: 9 таблиц и связи

Названия столбцов и размеры таблиц сверены с файлами при загрузке в Google Colab (`df.shape` и `df.columns`). Файл геолокации в проверке не участвовал.

| Таблица (файл) | Строк | Уровень строки | Ключевые столбцы | Роль в проекте |
|---|---|---|---|---|
| `olist_orders_dataset` | 99 441 | один заказ | `order_id`, `customer_id`, `order_status`, `order_purchase_timestamp`, `order_approved_at`, `order_delivered_carrier_date`, `order_delivered_customer_date`, `order_estimated_delivery_date` | основа: число заказов, период, просрочка |
| `olist_order_items_dataset` | 112 650 | позиция заказа | `order_id`, `order_item_id`, `product_id`, `seller_id`, `shipping_limit_date`, `price`, `freight_value` | выручка, связь заказа с товаром и продавцом |
| `olist_order_payments_dataset` | 103 886 | платёж по заказу | `order_id`, `payment_sequential`, `payment_type`, `payment_installments`, `payment_value` | способ оплаты, проверка сумм |
| `olist_order_reviews_dataset` | 99 224 | отзыв | `review_id`, `order_id`, `review_score`, `review_comment_title`, `review_comment_message`, `review_creation_date`, `review_answer_timestamp` | оценка, выборка комментариев |
| `olist_customers_dataset` | 99 441 | клиент в заказе | `customer_id`, `customer_unique_id`, `customer_zip_code_prefix`, `customer_city`, `customer_state` | штат клиента для доставки |
| `olist_sellers_dataset` | 3 095 | продавец | `seller_id`, `seller_zip_code_prefix`, `seller_city`, `seller_state` | каталог продавцов |
| `olist_products_dataset` | 32 951 | товар | `product_id`, `product_category_name`, `product_name_lenght`, `product_description_lenght`, `product_photos_qty`, `product_weight_g`, `product_length_cm`, `product_height_cm`, `product_width_cm` | категории |
| `product_category_name_translation` | 71 | категория | `product_category_name`, `product_category_name_english` | перевод названий категорий |
| `olist_geolocation_dataset` | не проверялась | точка по почтовому префиксу | префикс индекса, широта, долгота, город, штат | в проекте не используется (решено на Этапе 2: штаты берутся из таблиц клиентов и продавцов) |

В названиях столбцов `product_name_lenght` и `product_description_lenght` опечатка в самом наборе, при обработке используются эти написания.

## Связи

- `orders.order_id` → `order_items.order_id`, `order_payments.order_id`, `order_reviews.order_id` (один заказ ко многим строкам).
- `orders.customer_id` → `customers.customer_id`.
- `order_items.product_id` → `products.product_id`.
- `order_items.seller_id` → `sellers.seller_id`.
- `products.product_category_name` → `product_category_name_translation.product_category_name`.

## Что учесть при объединении

В одном заказе может быть несколько позиций, платежей и отзывов (строк в позициях и платежах больше, чем заказов). Прямое соединение размножает строки и завышает выручку. Поэтому позиции, платежи и отзывы сначала агрегируются до уровня заказа, и только потом объединяются с заказами, клиентами и продавцами.

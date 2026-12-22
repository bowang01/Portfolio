-- Demo data for local development.
-- Safe to re-run: it first removes the demo projects (by title) and demo interview questions it created before.
-- Usage (Docker Compose MySQL):
--   docker exec -i portfolio-mysql-1 mysql -uportfolio -pportfolio --default-character-set=utf8mb4 portfolio < sql/seed-demo.sql

SET NAMES utf8mb4;

-- ---------- clean previous demo rows ----------
CREATE TEMPORARY TABLE demo_ids AS
  SELECT id FROM projects
  WHERE title IN ('CloudShop', 'NovaBlog', 'TaskFlow', 'PulseChat', 'FitTrack', 'WeatherNow');
DELETE FROM project_accounts  WHERE project_id IN (SELECT id FROM demo_ids);
DELETE FROM project_endpoints WHERE project_id IN (SELECT id FROM demo_ids);
DELETE FROM project_images    WHERE project_id IN (SELECT id FROM demo_ids);
DELETE FROM projects          WHERE id IN (SELECT id FROM demo_ids);
DROP TEMPORARY TABLE demo_ids;
DELETE FROM interview_questions WHERE question LIKE '[Demo] %';

-- ---------- 1. CloudShop ----------
INSERT INTO projects (title, summary, description, cover_image, tags, live_url, github_url, test_notes, sort_order, created_at, updated_at)
VALUES ('CloudShop',
        'A full e-commerce flow with product catalog, cart, checkout and an admin back office.',
        'CloudShop is a demo online store.\n\nCustomers can browse products by category, search, add items to a cart and place orders. Admins manage products, stock and order status from a separate console.\n\nHighlights:\n- JWT authentication with refresh tokens\n- Redis cache for hot products\n- Order state machine (created → paid → shipped → done)',
        '/images/covers/shop.svg', 'Spring Boot, MySQL, Redis, Vue 3',
        'https://shop.example.com', 'https://github.com/example/cloudshop',
        'Sign in as the customer account, add two items to the cart and check out. Then sign in as admin and mark the order as shipped.',
        1, NOW(6), NOW(6));
SET @p = LAST_INSERT_ID();
INSERT INTO project_accounts (role_name, username, password, notes, project_id) VALUES
  ('Customer', 'demo_user', 'Demo@123', 'Has a saved address', @p),
  ('Admin', 'shop_admin', 'Admin@123', 'Can manage products and orders', @p);
INSERT INTO project_endpoints (method, url, description, project_id) VALUES
  ('GET', '/api/products?page=1&size=20', 'List products', @p),
  ('GET', '/api/products/{id}', 'Product detail', @p),
  ('POST', '/api/cart/items', 'Add item to cart', @p),
  ('POST', '/api/orders', 'Create order from cart', @p),
  ('PATCH', '/api/admin/orders/{id}/status', 'Update order status (admin)', @p);
INSERT INTO project_images (image_url, sort_order, project_id) VALUES
  ('/images/covers/shop.svg', 0, @p),
  ('/images/covers/board.svg', 1, @p),
  ('/images/covers/blog.svg', 2, @p);

-- ---------- 2. NovaBlog ----------
INSERT INTO projects (title, summary, description, cover_image, tags, live_url, github_url, test_notes, sort_order, created_at, updated_at)
VALUES ('NovaBlog',
        'A Markdown blog engine with tags, comments, full-text search and RSS.',
        'NovaBlog renders Markdown posts on the server with Thymeleaf.\n\nFeatures include drafts, scheduled publishing, tag pages, threaded comments with moderation and an RSS feed.',
        '/images/covers/blog.svg', 'Java, Thymeleaf, MySQL, Elasticsearch',
        'https://blog.example.com', 'https://github.com/example/novablog',
        'Write a draft as the author account, schedule it, then search for a word in its body.',
        2, NOW(6), NOW(6));
SET @p = LAST_INSERT_ID();
INSERT INTO project_accounts (role_name, username, password, notes, project_id) VALUES
  ('Author', 'writer', 'Writer@123', 'Can create and edit posts', @p),
  ('Reader', 'reader', 'Reader@123', 'Can comment', @p);
INSERT INTO project_endpoints (method, url, description, project_id) VALUES
  ('GET', '/api/posts', 'Published posts', @p),
  ('GET', '/api/search?q=spring', 'Full-text search', @p),
  ('GET', '/rss.xml', 'RSS feed', @p);
INSERT INTO project_images (image_url, sort_order, project_id) VALUES
  ('/images/covers/blog.svg', 0, @p);

-- ---------- 3. TaskFlow ----------
INSERT INTO projects (title, summary, description, cover_image, tags, live_url, github_url, test_notes, sort_order, created_at, updated_at)
VALUES ('TaskFlow',
        'A real-time Kanban board for small teams with drag-and-drop and live updates.',
        'TaskFlow keeps every board member in sync over WebSocket.\n\nCards can be dragged between columns, assigned, labelled and given due dates. An activity log records every change.',
        '/images/covers/board.svg', 'React, TypeScript, Node.js, WebSocket, PostgreSQL',
        'https://board.example.com', 'https://github.com/example/taskflow',
        'Open the board in two browser windows with different accounts and move a card. The other window updates instantly.',
        3, NOW(6), NOW(6));
SET @p = LAST_INSERT_ID();
INSERT INTO project_accounts (role_name, username, password, notes, project_id) VALUES
  ('Owner', 'alice', 'Alice@123', 'Board owner', @p),
  ('Member', 'bob', 'Bob@123', 'Can edit cards', @p),
  ('Viewer', 'guest', 'Guest@123', 'Read only', @p);
INSERT INTO project_endpoints (method, url, description, project_id) VALUES
  ('GET', '/api/boards/{id}', 'Board with columns and cards', @p),
  ('POST', '/api/cards', 'Create card', @p),
  ('PUT', '/api/cards/{id}/move', 'Move card to another column', @p),
  ('WS', '/ws/boards/{id}', 'Live board events', @p);
INSERT INTO project_images (image_url, sort_order, project_id) VALUES
  ('/images/covers/board.svg', 0, @p),
  ('/images/covers/shop.svg', 1, @p);

-- ---------- 4. PulseChat (no cover: shows gradient fallback) ----------
INSERT INTO projects (title, summary, description, cover_image, tags, live_url, github_url, test_notes, sort_order, created_at, updated_at)
VALUES ('PulseChat',
        'A lightweight group chat app with rooms, typing indicators and read receipts.',
        'PulseChat uses STOMP over WebSocket with a RabbitMQ broker so it can scale to several app instances.\n\nMessages are stored in MongoDB and paged when scrolling back.',
        NULL, 'Spring Boot, WebSocket, RabbitMQ, MongoDB',
        NULL, 'https://github.com/example/pulsechat',
        'Join the #general room with two accounts and send messages back and forth.',
        4, NOW(6), NOW(6));
SET @p = LAST_INSERT_ID();
INSERT INTO project_accounts (role_name, username, password, notes, project_id) VALUES
  ('User', 'chat_a', 'Chat@123', NULL, @p),
  ('User', 'chat_b', 'Chat@123', NULL, @p);
INSERT INTO project_endpoints (method, url, description, project_id) VALUES
  ('GET', '/api/rooms', 'List rooms', @p),
  ('GET', '/api/rooms/{id}/messages?before=', 'Message history (paged)', @p);

-- ---------- 5. FitTrack (no cover) ----------
INSERT INTO projects (title, summary, description, cover_image, tags, live_url, github_url, test_notes, sort_order, created_at, updated_at)
VALUES ('FitTrack',
        'A mobile-first workout log with charts for progress and weekly goals.',
        'FitTrack lets users log sets, reps and weight, then charts progress per exercise. Weekly goals send a reminder if they are behind.',
        NULL, 'Flutter, Firebase, Chart.js',
        'https://fit.example.com', NULL,
        NULL,
        5, NOW(6), NOW(6));
SET @p = LAST_INSERT_ID();
INSERT INTO project_accounts (role_name, username, password, notes, project_id) VALUES
  ('User', 'runner', 'Run@123', 'Has three months of sample workouts', @p);

-- ---------- 6. WeatherNow (no cover, no test data) ----------
INSERT INTO projects (title, summary, description, cover_image, tags, live_url, github_url, test_notes, sort_order, created_at, updated_at)
VALUES ('WeatherNow',
        'A tiny weather dashboard with a 7-day forecast and city search.',
        'A single-page app that calls a public weather API, caches results for ten minutes and remembers recent cities in local storage.',
        NULL, 'Vue 3, Vite, Tailwind CSS',
        'https://weather.example.com', 'https://github.com/example/weathernow',
        NULL,
        6, NOW(6), NOW(6));

-- ---------- interview questions ----------
INSERT INTO interview_questions (question, category, answer, created_at, updated_at) VALUES
  ('[Demo] What is the difference between HashMap and ConcurrentHashMap?', 'TECHNICAL',
   'HashMap is not thread-safe. ConcurrentHashMap (Java 8+) uses CAS plus synchronized on the first node of a bucket, so different buckets can be written in parallel. It also does not allow null keys or values.', NOW(6), NOW(6)),
  ('[Demo] Explain the Spring bean lifecycle.', 'TECHNICAL',
   'Instantiate → populate properties → Aware callbacks → BeanPostProcessor before-init → @PostConstruct / afterPropertiesSet / init-method → BeanPostProcessor after-init (proxies are created here) → in use → @PreDestroy / destroy.', NOW(6), NOW(6)),
  ('[Demo] What are the MySQL transaction isolation levels?', 'TECHNICAL',
   'READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ (InnoDB default) and SERIALIZABLE. InnoDB uses MVCC plus next-key locks to avoid most phantom reads under REPEATABLE READ.', NOW(6), NOW(6)),
  ('[Demo] Why can a MySQL index stop being used?', 'TECHNICAL',
   'Functions or implicit type conversion on the column, a leading wildcard in LIKE, OR with a non-indexed column, not following the leftmost-prefix rule of a composite index, or the optimizer deciding a full scan is cheaper.', NOW(6), NOW(6)),
  ('[Demo] How does Redis persist data?', 'TECHNICAL',
   'RDB snapshots (fork + copy-on-write) and AOF append-only logs with fsync policies. Since Redis 4 a hybrid mode writes an RDB preamble into the AOF for faster restarts.', NOW(6), NOW(6)),
  ('[Demo] What is the difference between processes and threads?', 'TECHNICAL',
   'A process has its own address space; threads in the same process share memory and resources. Thread switches are cheaper, but shared memory needs synchronization.', NOW(6), NOW(6)),
  ('[Demo] How would you design a URL shortener?', 'TECHNICAL',
   NULL, NOW(6), NOW(6)),
  ('[Demo] Tell me about yourself.', 'BEHAVIORAL',
   'Two-minute version: current role and stack, one project I am proud of with a measurable result, and why this position is the next step.', NOW(6), NOW(6)),
  ('[Demo] Describe a time you disagreed with a teammate.', 'BEHAVIORAL',
   'Use STAR: the situation, the technical disagreement, how I gathered data and proposed a small experiment, and the result we agreed on.', NOW(6), NOW(6)),
  ('[Demo] What is your biggest weakness?', 'BEHAVIORAL',
   'Pick a real but fixable one, show what I am doing about it and the progress so far.', NOW(6), NOW(6)),
  ('[Demo] Why do you want to join our company?', 'BEHAVIORAL',
   NULL, NOW(6), NOW(6));

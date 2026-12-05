# GEOMETRY Website 2.0 RC5
Рабочая ветка develop/website-v2. **Review only: публикация запрещена до отдельного разрешения и реализации production workflow.** 
## Локальный просмотр
```sh
node build.js
python -m http.server 8000 --directory dist
```
http://localhost:8000/ ; для карты нужен интернет. В скачанном статическом архиве сборка уже выполнена — запустить HTTP-сервер из распакованной папки.
## Архитектура
- src/index.html и src/legal/index.html: единые шаблоны RU/KY/EN, восемь сгенерированных входов.
- src/data/content.json: редакционный словарь, форматы, SEO, обновления. Источник пригоден для будущей CMS.
- src/data/inventory.geojson: публичный снимок KML 01.12.2026; Google Sheets — источник истины. Не данные о бронировании.
- src/js: City Explorer, Creative Studio, Creative Check, Compare, Campaign Builder, локализация и навигация.
- server/: исключительно синтетический loopback API; не входит в dist.
- deploy/: референсный Nginx для закрытого просмотра, не production.
- docs/: дорожная карта, архитектура, эксплуатация, реестр выпуска.
## Контроль качества
CI: сборка, проверка инвентаря и бюджета, контроль безопасности, тест SEO-конфигурации, обновления, API, браузерная регрессия, сквозной тест API и axe. Карта в CI использует подмену тайлов. Сначала формируется geometry-website-review (не прошедший все тесты автоматически), после успеха всех шагов — geometry-website-validated и SHA-256 manifest в quality reports.
## Границы
Локальный просмотр JPG/PNG/WebP и MP4/WebM зависит от декодера браузера; лимиты 10/100 МБ относятся к студии, а не эфиру. Физическая геометрия моделей и split условны. Фото не сопоставлены с ID; метрики аудитории не подтверждены. Заявки не отправляются в отдел продаж. Юридические тексты и переводы предварительны. noindex не ограничивает доступ. Не включать GMTR_ALLOW_INDEX или production без утверждения домена и всего объёма выпуска.
## Текущая приёмка
[Final Release Audit](docs/final-release-audit.md) · [Машинный реестр](docs/release-status.json) · [Дорожная карта](docs/roadmap.md) · [Архитектура](docs/architecture.md) · [Эксплуатация](docs/operations.md).
CMS, WEB-реестр, личный кабинет и QR Gateway — отдельные будущие этапы.

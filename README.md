# Mountain Simulator

Смешная 3D-игра про гору: лыжник, альпинист и парашютист, восемь карт, мультиплеер, друзья и таблица рекордов. Produced by Matvei.

## Как запустить сайт

1. Firebase → Authentication → Sign-in method: включить Email/Password.
2. Firebase → Realtime Database → Rules: вставить содержимое `database.rules.json` и нажать Publish.
3. Вставить настройки веб-приложения Firebase в `js/config.js`.
4. GitHub → Settings → Pages: Deploy from a branch, ветка `main`, папка `/ (root)`.
5. Зарегистрироваться в игре и сразу задать пароль админа по адресу с `#admin`.

Забрать права у всех админов и задать новый пароль: удалить узел `secret` в Realtime Database → Data.

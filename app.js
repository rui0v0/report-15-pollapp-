const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const csrf = require('csurf');
const helmet = require('helmet');
const path = require('path');

const pollsRouter = require('./routes/polls');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── XSS・クリックジャッキング等のセキュリティヘッダー ───
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],      // 自分のオリジンのみ許可
      scriptSrc:  ["'self'"],      // 外部スクリプト禁止 → XSS緩和
      styleSrc:   ["'self'", "'unsafe-inline'"], // インラインCSSは許可（Pugで使用）
    }
  }
}));

// ─── 基本ミドルウェア ───
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ─── セッション（CSRFトークンの保管に使用）───
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,   // JSからCookieを読めなくする（XSS対策）
    sameSite: 'lax',  // 別サイトからのPOSTにCookieを付けない（CSRF対策）
  }
}));

// ─── CSRFトークン（全ルートに適用）───
const csrfProtection = csrf();
app.use(csrfProtection);

// テンプレート全体でCSRFトークンを使えるようにする
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  next();
});

// CSRFエラーのハンドラ
app.use((err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).send('不正なリクエストです（CSRFトークンが無効）');
  }
  next(err);
});

// ─── ルーティング ───
app.use('/', pollsRouter);

app.listen(PORT, () => {
  console.log(`サーバー起動中: http://localhost:${PORT}`);
});

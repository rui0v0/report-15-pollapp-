const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const DATA_PATH = path.join(__dirname, '../data/polls.json');

// JSONファイルの読み書きヘルパー
function readPolls() {
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
}

function writePolls(polls) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(polls, null, 2));
}

// GET / — アンケート一覧
router.get('/', (req, res) => {
  const polls = readPolls();
  res.render('index', { polls });
});

// GET /vote/:id — 投票ページ
router.get('/vote/:id', (req, res) => {
  const polls = readPolls();
  const poll = polls.find(p => p.id === req.params.id);
  if (!poll) return res.status(404).send('アンケートが見つかりません');

  // 投票済みチェック（Cookie）
  const voted = req.cookies[`voted_${poll.id}`];
  if (voted) return res.redirect(`/result/${poll.id}`);

  res.render('vote', { poll });
});

// POST /vote/:id — 投票処理
router.post('/vote/:id', (req, res) => {
  const polls = readPolls();
  const poll = polls.find(p => p.id === req.params.id);
  if (!poll) return res.status(404).send('アンケートが見つかりません');

  // 投票済みチェック
  if (req.cookies[`voted_${poll.id}`]) {
    return res.redirect(`/result/${poll.id}`);
  }

  const optionIndex = parseInt(req.body.option, 10);
  if (isNaN(optionIndex) || !poll.options[optionIndex]) {
    return res.status(400).send('不正な選択肢です');
  }

  // 票数を加算して保存
  poll.options[optionIndex].votes += 1;
  writePolls(polls);

  // 投票済みCookieをセット（1日有効）
  res.cookie(`voted_${poll.id}`, '1', { maxAge: 86400000, httpOnly: true });
  res.redirect(`/result/${poll.id}`);
});

// GET /result/:id — 結果表示
router.get('/result/:id', (req, res) => {
  const polls = readPolls();
  const poll = polls.find(p => p.id === req.params.id);
  if (!poll) return res.status(404).send('アンケートが見つかりません');

  const total = poll.options.reduce((sum, o) => sum + o.votes, 0);
  res.render('result', { poll, total });
});

module.exports = router;

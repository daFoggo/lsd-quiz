#!/usr/bin/env node
/* Gộp data/subject.json + data/<chapter>.json thành js/data.js
 * (định dạng window.EDUQUIZ_DATA mà js/app.js đọc).
 * Sửa câu hỏi thì sửa trong data/*.json rồi chạy lại: node scripts/build_data.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const OUT_FILE = path.join(ROOT, 'js', 'data.js');
const CHAPTER_ORDER = ['c1', 'c2', 'c3', 'lms', 'rv1', 'rv2', 'rv3'];

const subject = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'subject.json'), 'utf8'));
const chapters = CHAPTER_ORDER.map((id) =>
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${id}.json`), 'utf8'))
);

const payload = { subject, chapters, builtAt: new Date().toISOString() };
const banner = '/* File được tạo tự động bởi build_data.js — đừng sửa tay. */\n';
fs.writeFileSync(OUT_FILE, banner + `window.EDUQUIZ_DATA = ${JSON.stringify(payload)};\n`);

const total = chapters.reduce((sum, c) => sum + c.questions.length, 0);
console.log(`OK: ${chapters.length} chương, ${total} câu hỏi -> ${path.relative(ROOT, OUT_FILE)}`);

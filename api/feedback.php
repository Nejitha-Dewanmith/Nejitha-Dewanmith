<?php
// Feedback API for the portfolio. Needs PHP 7.4+ with the pdo_sqlite extension (WAMP has it).
// To lock the API to your site, replace * with your site address, e.g. https://username.github.io
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

function out($code, $data) { http_response_code($code); echo json_encode($data); exit; }

$dir = __DIR__ . '/data';
if (!is_dir($dir)) { mkdir($dir, 0755, true); }
$db = new PDO('sqlite:' . $dir . '/feedback.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec('PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT, feedback_id INTEGER NOT NULL REFERENCES feedback(id) ON DELETE CASCADE,
  name TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $items = $db->query('SELECT id, name, message, created_at FROM feedback ORDER BY id DESC LIMIT 200')->fetchAll(PDO::FETCH_ASSOC);
  $stmt = $db->prepare('SELECT id, name, message, created_at FROM replies WHERE feedback_id = ? ORDER BY id ASC');
  foreach ($items as &$it) { $stmt->execute([$it['id']]); $it['replies'] = $stmt->fetchAll(PDO::FETCH_ASSOC); }
  out(200, $items);
}

$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) { out(400, ['error' => 'Invalid request']); }
if (!empty($in['website'])) { out(200, ['ok' => true]); }            // spam trap: real visitors leave it empty
$name = trim(mb_substr((string)($in['name'] ?? ''), 0, 60));
$msg  = trim(mb_substr((string)($in['message'] ?? ''), 0, 1000));
if ($name === '' || $msg === '') { out(400, ['error' => 'Name and message are required']); }

if (($in['type'] ?? '') === 'reply') {
  $fid = (int)($in['feedback_id'] ?? 0);
  $chk = $db->prepare('SELECT 1 FROM feedback WHERE id = ?'); $chk->execute([$fid]);
  if (!$chk->fetch()) { out(404, ['error' => 'Feedback not found']); }
  $db->prepare('INSERT INTO replies (feedback_id, name, message) VALUES (?, ?, ?)')->execute([$fid, $name, $msg]);
} else {
  $db->prepare('INSERT INTO feedback (name, message) VALUES (?, ?)')->execute([$name, $msg]);
}
out(201, ['ok' => true]);

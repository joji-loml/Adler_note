// api/today.js — 今日阿德勒語錄 API（CommonJS，相容 Vercel 預設 Node.js 環境）
// 用法：
//   /api/today              → JSON
//   /api/today?format=text  → 純文字（適合 iPhone 捷徑）

// 使用 require 讀取 JSON，Vercel 打包時會自動把 quotes.json 一併帶入函式
const quotes = require("../quotes.json");

const TW_OFFSET_MS = 8 * 60 * 60 * 1000; // 台灣時間 UTC+8

// 以台灣時間的「自 1970-01-01 起經過的天數」當索引，與 index.html 的每日推薦邏輯一致
function taiwanDayNumber() {
  return Math.floor((Date.now() + TW_OFFSET_MS) / 86400000);
}

module.exports = (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  if (!Array.isArray(quotes) || quotes.length === 0) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ error: "quotes.json 內容為空或格式錯誤" }));
  }

  const item = quotes[taiwanDayNumber() % quotes.length];

  // 同一天內快取 5 分鐘，隔天自然換新
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300");

  const format = String((req.query && req.query.format) || "").toLowerCase();

  if (format === "text") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("「" + item.quote + "」—— 阿德勒（" + item.concept + "）");
  }

  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(
    JSON.stringify({
      concept: item.concept,
      quote: item.quote,
      explanation: item.explanation,
      action: item.action,
      url: host ? proto + "://" + host : "",
    })
  );
};

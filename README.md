[chat.js](https://github.com/user-attachments/files/36205104/chat.js)
// Vercel serverless function (เวอร์ชันฟรี): ส่งคำถามไปให้ Gemini API
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 6000) {
    return res.status(400).json({ error: 'bad request', detail: 'bad prompt' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'no key', detail: 'GEMINI_API_KEY ยังไม่ได้ตั้งค่า' });
  }
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 800 }
        })
      }
    );
    if (!r.ok) {
      const raw = await r.text();
      let detail = raw.slice(0, 200);
      try { detail = JSON.parse(raw).error.message.slice(0, 200); } catch (e) {}
      return res.status(r.status === 429 ? 429 : 502).json({ error: 'upstream error', detail: model + ': ' + detail });
    }
    const data = await r.json();
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map(p => p.text || '').join('').trim();
    if (!text) return res.status(502).json({ error: 'empty', detail: 'โมเดลไม่ตอบข้อความ' });
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: 'fetch failed', detail: String(e).slice(0, 200) });
  }
};

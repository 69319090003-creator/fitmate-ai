// Vercel serverless function (เวอร์ชันฟรี): ส่งคำถามไปให้ Gemini API ผ่าน API key จาก Google AI Studio
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 6000) {
    return res.status(400).json({ error: 'bad request' });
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
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: 'upstream error' });
    const data = await r.json();
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content.parts) || [];
    const text = parts.map(p => p.text || '').join('').trim();
    if (!text) return res.status(502).json({ error: 'empty' });
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: 'upstream error' });
  }
}

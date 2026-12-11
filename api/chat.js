
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'method not allowed'
    });
  }

  const prompt = req.body?.prompt;

  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({
      error: 'bad request'
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY missing'
    });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [{
            role: 'user',
            parts: [{ text: prompt }]
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: 'Gemini API error',
        detail: data.error?.message || 'Unknown error'
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(p => p.text || '').join('');

    if (!answer) {
      return res.status(502).json({
        error: 'Empty response'
      });
    }

    return res.status(200).json({
      text: answer
    });

  } catch (error) {
    return res.status(500).json({
      error: 'Server error'
    });
  }
};

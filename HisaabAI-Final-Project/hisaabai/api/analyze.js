module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'GEMINI_API_KEY is not configured' });
  try {
    const { entries = [], systemPrompt = '' } = req.body || {};
    if (!Array.isArray(entries) || entries.length === 0) return res.status(400).json({ error: 'No entries supplied' });
    const prompt = `${systemPrompt}\n\nTRANSACTION DATA (JSON):\n${JSON.stringify(entries, null, 2)}`;
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 1200 } })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.error?.message || 'Gemini request failed' });
    const analysis = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    if (!analysis) return res.status(502).json({ error: 'Empty AI response' });
    return res.status(200).json({ analysis });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Unexpected server error' });
  }
};

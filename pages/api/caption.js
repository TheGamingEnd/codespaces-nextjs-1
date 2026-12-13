export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: 'Missing GROQ_API_KEY in your environment variables.' });
  const { name = '', lang = 'en', tone = 'warm', event = 'birthday' } = req.body || {};
  const kinds = { birthday: 'birthday wish', anniversary: 'wedding anniversary wish', festival: 'festival greeting', congratulations: 'congratulations message', condolence: 'respectful condolence message', thanks: 'thank-you message' };
  const kind = kinds[event] || kinds.birthday;
  const language = { en: 'English', hi: 'Hindi', mr: 'Marathi' }[lang] || 'English';
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}),
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You write short messages for social media posters. Return JSON only, like {"caption":"..."}. One or two sentences, no hashtags, no emojis.' },
          { role: 'user', content: `Write a ${String(tone).slice(0, 20)} ${kind} in ${language} for ${String(name).slice(0, 80) || 'a friend'}.` },
        ],
      }),
    });
    if (!r.ok) {
      let detail = '';
      try { detail = (await r.json()).error?.message || ''; } catch (e) {}
      return res.status(502).json({ error: r.status === 429 ? 'Free limit reached. Try again in a minute.' : `AI error (${r.status}). ${detail}`.slice(0, 200) });
    }
    const data = await r.json();
    const raw = String(data.choices[0].message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '');
    const parsed = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    return res.status(200).json({ caption: String(parsed.caption || '').trim() });
  } catch (e) {
    return res.status(502).json({ error: 'Could not write a caption. Try again.' });
  }
}
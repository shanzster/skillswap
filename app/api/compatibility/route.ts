import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { myProfile, theirProfile, post } = await req.json();

  const apiKey = process.env.GROQ_API_KEY;
  console.log('[compatibility] API key present:', !!apiKey, '| key prefix:', apiKey?.slice(0, 8));
  if (!apiKey) return NextResponse.json({ score: 0, reason: 'No API key configured' }, { status: 500 });

  const prompt = `You are a skill-swap compatibility scorer. Use SEMANTIC understanding — not word-for-word matching. Consider related fields, overlapping domains, and transferable skills as good matches.

Examples of semantic matches:
- "Painter" matches "Mural Painter", "Furniture Painter", "Artsy", "Visual Arts", "Illustration"
- "JavaScript" matches "React", "Node.js", "Web Dev", "Frontend"
- "Photography" matches "Photo Editing", "Visual Content", "Lightroom"

User A (the viewer):
- Skills they can teach: ${myProfile.skills_to_teach?.join(', ') || 'none listed'}
- Bio: ${myProfile.bio || 'none'}

Post by User B:
- Title: ${post.title}
- User B teaches: ${post.skill_to_teach}
- User B wants to learn: ${post.skill_to_learn}
- User B's skills: ${theirProfile.skills_to_teach?.join(', ') || 'none listed'}
- User B's bio: ${theirProfile.bio || 'none'}

Score how well User A and this post are a match for a skill swap:
- High score (70-100): User A's skills semantically relate to what User B wants to learn
- Medium score (40-69): Partial overlap or adjacent domains
- Low score (0-39): No meaningful connection

Return ONLY valid JSON: {"score": 85, "reason": "One sentence why they match or don't."}`;


  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 120,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.log('[compatibility] Groq error:', res.status, errText);
      return NextResponse.json({ score: 0, reason: 'AI unavailable' }, { status: 200 });
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content ?? '{}';
    console.log('[compatibility] Groq raw response:', raw);
    // Extract JSON from response (may have extra text)
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return NextResponse.json({ score: 0, reason: 'Could not parse response' });
    const parsed = JSON.parse(match[0]);
    return NextResponse.json({ score: Math.min(100, Math.max(0, parsed.score ?? 0)), reason: parsed.reason ?? '' });
  } catch {
    return NextResponse.json({ score: 0, reason: 'AI unavailable' });
  }
}

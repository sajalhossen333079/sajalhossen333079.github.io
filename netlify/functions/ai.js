export default async (request) => {
  if (request.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { "Content-Type": "application/json" } });
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return new Response(JSON.stringify({ error: "AI service is not configured. Add OPENAI_API_KEY in Netlify environment variables." }), { status: 503, headers: { "Content-Type": "application/json" } });
  try {
    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
    const safeMessages = messages.filter(m => ["user", "assistant"].includes(m.role) && typeof m.content === "string").map(m => ({ role: m.role, content: m.content.slice(0, 6000) }));
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "system", content: "You are Antor AI, the helpful assistant inside the ANTOR RIFT website. Answer clearly and naturally. Use Bangla when the user writes Bangla." }, ...safeMessages], temperature: 0.7 })
    });
    const data = await response.json();
    if (!response.ok) return new Response(JSON.stringify({ error: data.error?.message || "OpenAI request failed" }), { status: response.status, headers: { "Content-Type": "application/json" } });
    return new Response(JSON.stringify({ reply: data.choices?.[0]?.message?.content || "I could not generate a response." }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: "AI request failed" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
};

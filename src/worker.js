// Serves /api/brain. Files in public/ are served automatically.
// Needs a secret named GEMINI_API_KEY.
async function brain(request, env) {
    const q = new URL(request.url).searchParams;
    const n = k => Math.min(Math.max(parseInt(q.get(k), 10) || 0, 0), 100000);
    const stats = { pets: n("pets"), throws: n("tosses"), drags: n("drags"), streak: n("streak"), unitsDone: n("unit"), doNotRepeat: (q.get("last") || "").slice(0, 500) };
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are Gerald, a cat in a German-learning app. Be playful and kind, never threatening. Reply with JSON only: " +
          '{"pace": 20-70, "climbAfter": 4-30, "idle": [3 lines], "petted": [2 lines], "thrown": [2 lines], "right": [2 lines], "wrong": [2 lines]}. ' +
          "Each line is under 40 characters. Let the stats shape his mood." }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify(stats) }] }],
        generationConfig: { responseMimeType: "application/json", maxOutputTokens: 1000 }
      })
    });
    if (!res.ok) return new Response("AI error", { status: 502 });
    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.filter(p => !p.thought).map(p => p.text || "").join("");
    try {
      const profile = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      return Response.json(profile);
    } catch (e) {
      return new Response("Bad reply", { status: 502 });
    }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/api/brain" && request.method === "GET") {
      return brain(request, env);
    }
    return new Response("Not found", { status: 404 });
  }
};

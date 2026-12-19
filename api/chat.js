const VALID_MOODS = new Set(["laugh", "confused", "angry", "smile", "neutral"]);

function clampDelta(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-3, Math.min(2, Math.round(n)));
}

function extractJsonObject(text) {
  if (!text) return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const {
      message,
      history = [],
      systemPrompt = "",
      currentScore = 7,
      strikes = 0,
      mode = "chat",
    } = body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "Missing GEMINI_API_KEY" });
    }

    const safeHistory = Array.isArray(history) ? history.slice(-12) : [];
    const contents = [
      ...safeHistory.map((m) => ({
        role: m?.role === "assistant" ? "model" : "user",
        parts: [{ text: String(m?.content || "") }],
      })),
      { role: "user", parts: [{ text: String(message || "") }] },
    ];

    const contractInstruction =
      mode === "feedback"
        ? `Devuelve SOLO un JSON válido (sin markdown ni texto extra) con esta forma:
{"reply":"resumen breve en español con qué hice bien, qué mejorar y una frase alternativa","score":0}`
        : `Devuelve SOLO un JSON válido (sin markdown ni texto extra) con esta forma:
{"reply":"1-2 frases naturales para voz alta","mood":"laugh|confused|angry|smile|neutral","scoreDelta":0,"hangup":false}
Reglas de personalidad:
- Humor humano y cómplice: si el usuario remata un chiste o una ocurrencia ingeniosa (como lo del viento y los desiertos), usa mood "laugh" y scoreDelta +1 o +2.
- Si dice algo incoherente o sin sentido, usa mood "confused" y scoreDelta -1.
- Si es grosero o falta al respeto, usa mood "angry" y scoreDelta negativo (-1 a -3).
- Si lleva una conversación sólida o amena, usa "smile" o "neutral".
- Pon "hangup": true solo si el insulto/grosería es grave o si ya lleva varios avisos (strikes >= 2) y el tono es insostenible.
Contexto actual: nota=${currentScore}/10, avisos=${strikes}.`;

    const combinedSystemPrompt = [systemPrompt, contractInstruction]
      .filter(Boolean)
      .join("\n\n");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: combinedSystemPrompt }] },
        generationConfig: {
          responseMimeType: "application/json",
        },
        contents,
      }),
    });

    const rawText = await response.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { error: rawText || "Invalid JSON from Gemini" };
    }

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || data?.error || "Gemini API error",
      });
    }

    const modelText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("") || "";

    const parsed = extractJsonObject(modelText);

    if (mode === "feedback") {
      const reply =
        parsed?.reply ||
        modelText ||
        "Buena sesión. Sigue manteniendo el ritmo y remata con ejemplos concretos.";
      const score = Number.isFinite(Number(parsed?.score))
        ? Math.max(0, Math.min(10, Number(parsed.score)))
        : null;
      return res.status(200).json({ reply, score });
    }

    const reply =
      typeof parsed?.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : modelText.trim() || "Te escucho.";

    const mood = VALID_MOODS.has(parsed?.mood) ? parsed.mood : "neutral";
    const scoreDelta = clampDelta(parsed?.scoreDelta);
    const hangup = Boolean(parsed?.hangup);

    return res.status(200).json({
      reply,
      mood,
      scoreDelta,
      hangup,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Server error" });
  }
}

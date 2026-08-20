export async function groqChat(
  messages,
  { model, temperature = 0, responseFormat } = {},
) {
  if (!process.env.GROQ_API_KEY) throw new Error("Missing GROQ_API_KEY");
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: model || process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      temperature,
      messages,
      ...(responseFormat ? { response_format: responseFormat } : {}),
    }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d?.error?.message || "Groq request failed");
  return d.choices?.[0]?.message?.content || "";
}
export async function groqVision(dataUrl, prompt) {
  if (!process.env.GROQ_API_KEY) throw new Error("Missing GROQ_API_KEY");
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model:
        process.env.GROQ_VISION_MODEL ||
        "meta-llama/llama-4-scout-17b-16e-instruct",
      temperature: 0,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d?.error?.message || "Groq vision request failed");
  return d.choices?.[0]?.message?.content || "";
}

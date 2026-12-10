export function detectProvider(apiKey = "") {
  if (!apiKey || apiKey.toLowerCase() === "ollama") return "ollama";
  if (apiKey.startsWith("AIza") || apiKey.startsWith("AQ.")) return "gemini";
  if (apiKey.startsWith("sk-ant-")) return "claude";
  if (apiKey.startsWith("sk-")) return "openai";
  return "openai";
}

export async function callModel({ prompt, apiKey = "", model = "", provider = "" }) {
  const activeProvider = provider || detectProvider(apiKey);

  if (activeProvider === "gemini") {
    const modelName = model || "gemini-3.5-flash-lite";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1 }
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || "Gemini API error");
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }

  if (activeProvider === "claude") {
    const modelName = model || "claude-3-5-sonnet-latest";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: modelName,
        max_tokens: 2048,
        temperature: 0.1,
        messages: [{ role: "user", content: prompt }]
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || "Claude API error");
    return data?.content?.[0]?.text || "";
  }

  if (activeProvider === "ollama") {
    const modelName = model || "qwen2.5-coder:7b";
    const res = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelName,
        prompt,
        stream: false,
        options: { temperature: 0.1 }
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "Ollama error");
    return data?.response || "";
  }

  const modelName = model || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: modelName,
      temperature: 0.1,
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || "OpenAI API error");
  return data?.choices?.[0]?.message?.content || "";
}

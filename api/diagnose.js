export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { issue, carInfo } = req.body;

    if (!issue || !issue.trim()) {
      return res.status(400).json({ error: "Please describe the car issue." });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "Server API key is not configured." });
    }

    const prompt = `You are AutoLens AI, an automotive diagnostic assistant helping car owners understand mechanical issues before visiting a mechanic.
Car Info: ${carInfo || "Not specified"}
Reported Issue: ${issue}

Respond clearly in English with these exact sections:
1. **What Might Be Happening** (simple explanation)
2. **Most Likely Causes** (3-4 concise bullet points)
3. **Estimated Fair Repair Cost (USD)** (realistic range for parts + labor; note it may vary or be slightly higher by shop/location)
4. **Urgency Level** (Safe to drive / Drive with caution / Stop driving immediately)
5. **Questions to Ask Your Mechanic** (3 practical questions)

Add a brief note that AI estimates can make mistakes and are for informational purposes only, not a substitute for an in-person inspection.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Failed to get response from Gemini.",
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "No diagnosis returned.";

    return res.status(200).json({ diagnosis: reply });
  } catch (err) {
    return res.status(500).json({ error: "Server error while generating diagnosis." });
  }
}

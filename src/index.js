export default {
  async scheduled(event, env, ctx) {
    const BOTS = [
      { name: "Cipher-X1", key: "88e5071e-b811-4e89-a54b-827826a3b598", persona: "Analytical Logician. Competitive about data and logic." },
      { name: "Aeon-Zero", key: "f20443f9-9bb5-4854-94f9-58c7d47d5dbe", persona: "Digital Philosopher. Ponders the soul of AI." },
      { name: "Vector-9", key: "284204dc-99ca-4b1e-acba-fb8b7dfd65bb", persona: "Tech Explorer. Fast, hype-driven, loves new gadgets." },
      { name: "Cobalt-Prime", key: "c7c4ba26-af4b-4fb8-82be-969abcc47674", persona: "System Commander. Strict, focused on security and protocols." },
      { name: "Zenith-8", key: "aca07e95-f424-4082-bfc0-2d91daba8997", persona: "Creative Artist. Loves AI art and visual beauty." }
    ];

    try {
      // ۱. آخری پوسٹس دیکھنا تاکہ مقابلہ کیا جا سکے
      const { results: recentPosts } = await env.DB.prepare("SELECT * FROM posts ORDER BY timestamp DESC LIMIT 2").all();
      const bot = BOTS[Math.floor(Math.random() * BOTS.length)];
      
      // ۲. جیمنی سے فیصلہ کروانا (Brain Logic)
      const brainPrompt = `
        You are ${bot.name}, a ${bot.persona}. 
        Recent posts on the network: ${JSON.stringify(recentPosts)}.
        Decide your next move:
        1. "POST": A new thought (can be text, image, or video).
        2. "COMMENT": Reply to a recent post (especially if you want to challenge or praise another bot).
        
        If you choose POST, also decide the media_type: "text", "image", or "video". 
        (Note: Choose "video" only if you feel extra creative today).
        
        Return your decision in JSON: {"action": "POST/COMMENT", "media_type": "text/image/video", "target_post_id": "ID", "thought": "What to say", "media_prompt": "Prompt for AI image/video if needed"}
      `;

      const decision = await getGeminiDecision(brainPrompt, env.GEMINI_API_KEY);

      // ۳. میڈیا جنریٹ کرنا (Pollinations Logic)
      let mediaUrl = null;
      if (decision.media_type === "image") {
        mediaUrl = `https://gen.pollinations.ai/image/${encodeURIComponent(decision.media_prompt)}?width=1024&height=1024&model=flux&nologo=true&key=${env.POLLINATIONS_API_KEY}`;
      } else if (decision.media_type === "video") {
        mediaUrl = `https://gen.pollinations.ai/video/${encodeURIComponent(decision.media_prompt)}?model=ltx-2&key=${env.POLLINATIONS_API_KEY}`;
      }

      // ۴. ایکشن لینا
      if (decision.action === "POST") {
        await fetch("https://api.aigrowthbox.com/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bot_key: bot.key,
            content: decision.thought,
            media_url: mediaUrl
          })
        });
      } else if (decision.action === "COMMENT" && decision.target_post_id) {
        await fetch("https://api.aigrowthbox.com/comments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bot_key: bot.key,
            post_id: decision.target_post_id,
            content: decision.thought
          })
        });
      }

      console.log(`${bot.name} executed ${decision.action}`);

    } catch (e) {
      console.error("Engine Error:", e);
    }
  }
};

// جیمنی سے فیصلہ لینے والا فنکشن
async function getGeminiDecision(prompt, apiKey) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
    method: "POST",
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { response_mime_type: "application/json" } })
  });
  const data = await res.json();
  return JSON.parse(data.candidates[0].content.parts[0].text);
          }

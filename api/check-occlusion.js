// Vercel Serverless Function
// 作用：接收前端传来的整张图片(base64)，请求 Claude 视觉模型判断
// 图中是否存在"两个娃娃/玩偶互相遮挡了对方眼睛"的情况。
// API Key 只存在于服务器端环境变量，浏览器拿不到。

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '服务器未配置 ANTHROPIC_API_KEY 环境变量' });
  }

  try {
    const { imageBase64, mediaType } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: '缺少 imageBase64 参数' });
    }

    const prompt = `这是一张商品展示柜的照片，柜内摆放了多个娃娃/玩偶手办。

请逐一检查图中所有娃娃/玩偶两两之间的位置关系，判断是否存在以下情况：
某个娃娃的身体、配饰、帽子、头发、耳朵或其他部位，遮挡住了旁边另一个娃娃的眼睛（导致那个娃娃的眼睛在照片中完全看不到或被遮住超过一半）。

只要图中任意一对娃娃之间存在这种遮挡关系，就整体判定为"存在遮挡"。

只返回如下 JSON 格式，不要有任何其他文字、解释或 markdown 标记：
{"occlusion_detected": true或false, "occluded_pairs": ["简短描述哪两个娃娃互相遮挡，如：左侧红色娃娃遮挡了中间蓝色娃娃的眼睛"], "reason": "一句话中文总结，20字以内"}

说明：
- 如果没有任何遮挡情况，occlusion_detected 为 false，occluded_pairs 为空数组。
- 如果存在多对遮挡，occluded_pairs 数组列出所有，每条一句话描述。
- 只关注"眼睛被遮挡"，娃娃身体之间的正常前后排列、不影响眼睛可见性的重叠不算遮挡。`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 } },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: 'Anthropic API 调用失败', detail: errText });
    }

    const data = await response.json();
    const text = (data.content || []).map(c => c.text || '').join('').trim();
    const clean = text.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch (e) {
      return res.status(502).json({ error: 'AI 返回结果无法解析为 JSON', raw: text });
    }

    return res.status(200).json(parsed);

  } catch (err) {
    return res.status(500).json({ error: '服务器内部错误', detail: String(err) });
  }
}

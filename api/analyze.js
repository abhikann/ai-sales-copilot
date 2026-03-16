export default async function handler(req, res) {
    // Only allow POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const { emailText } = req.body;
    if (!emailText) {
        return res.status(400).json({ error: 'Missing emailText in request body' });
    }

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !GEMINI_API_KEY) {
        return res.status(500).json({ error: 'Server environment variables not configured.' });
    }

    try {
        // Step 1: Call Gemini API
        const promptText = `
        You are an expert sales assistant. Analyze the following customer email.
        
        Task:
        1. Determine the sentiment. It MUST be exactly one of these three words: "Positive", "Negative", or "Urgent".
        2. Draft a reply. The reply MUST be exactly 3 sentences long.
        
        Output format:
        Return ONLY a valid JSON object with the keys "sentiment" and "draft_reply". Do not include markdown formatting like \`\`\`json.
        
        Email:
        "${emailText}"
        `;

        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
        const geminiResponse = await fetch(geminiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: promptText }] }],
                generationConfig: { temperature: 0.2 }
            })
        });

        if (!geminiResponse.ok) {
            throw new Error(`Gemini API Error: HTTP ${geminiResponse.status}`);
        }

        const geminiData = await geminiResponse.json();
        let responseText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!responseText) {
            throw new Error("Invalid response format from Gemini API.");
        }

        const cleanJsonString = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        let sentiment = "Unknown";
        let draft_reply = "Error parsing reply.";
        
        try {
            const parsedData = JSON.parse(cleanJsonString);
            sentiment = parsedData.sentiment || "Unknown";
            draft_reply = parsedData.draft_reply || "Error parsing reply.";
        } catch (e) {
            console.error("Parse Error. Raw text:", responseText);
            throw new Error("Failed to parse Gemini AI response.");
        }

        // Step 2: Save to Supabase using REST API (to avoid needing the npm package)
        const supabaseUrl = `${SUPABASE_URL}/rest/v1/analyzed_emails`;
        const supabaseResponse = await fetch(supabaseUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
                original_email: emailText,
                sentiment: sentiment,
                draft_reply: draft_reply
            })
        });

        if (!supabaseResponse.ok) {
            const err = await supabaseResponse.text();
            throw new Error(`Supabase DB Error: HTTP ${supabaseResponse.status} - ${err}`);
        }

        // Return the final result to the frontend
        return res.status(200).json({ sentiment, draft_reply });

    } catch (error) {
        console.error('Serverless Function Error:', error);
        return res.status(500).json({ error: error.message });
    }
}

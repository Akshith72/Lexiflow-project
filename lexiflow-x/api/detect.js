const { GoogleGenerativeAI } = require('@google/generative-ai');

const defaultErrorResponse = {
    isAI: false,
    confidence: 50,
    perplexity: 0,
    burstiness: 0
};

exports.handler = async (request) => {
    // Handle OPTIONS request for CORS
    if (request.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type'
            },
            body: ''
        };
    }

    // Handle POST request
    if (request.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ error: 'Method not allowed', ...defaultErrorResponse })
        };
    }

    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    error: "API key not set",
                    ...defaultErrorResponse
                })
            };
        }

        const data = JSON.parse(request.body || '{}');
        const text = (data.text || '').trim();

        if (text.length < 50) {
            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    error: "Text too short",
                    ...defaultErrorResponse
                })
            };
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        const prompt = `Is this AI or human? Respond JSON only: {"isAI": true, "confidence": 85, "reasoning": "why"}\n\nText: "${text}"`;

        const generateResult = await model.generateContent(prompt);
        const response = await generateResult.response;
        let resultText = response.text().trim();

        // Clean up markdown code blocks if present
        if (resultText.includes('```')) {
            const parts = resultText.split('```');
            resultText = parts[1] ? parts[1].replace(/json/gi, '').trim() : resultText;
        }

        const result = JSON.parse(resultText);
        result.perplexity = 0;
        result.burstiness = 0;

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify(result)
        };

    } catch (error) {
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: error.message,
                ...defaultErrorResponse
            })
        };
    }
};
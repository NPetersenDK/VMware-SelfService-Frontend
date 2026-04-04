const { getUserEmail } = require('../shared/auth');

module.exports = async function (context, req) {
    const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:7071';

    // Extract email from auth claims — cannot be manipulated by the end user
    const responsible = getUserEmail(req);
    if (!responsible) {
        context.res = {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
            body: { status: 'error', message: 'Could not determine authenticated user.' }
        };
        return;
    }

    // Override any client-sent responsible value with the authenticated email
    const payload = { ...(req.body || {}), responsible };

    const backendApiKey = process.env.BACKEND_API_KEY;
    const backendHeaders = {
        'Content-Type': 'application/json',
        ...(backendApiKey ? { 'x-functions-key': backendApiKey } : {})
    };

    try {
        const response = await fetch(`${backendUrl}/api/CreateVM`, {
            method: 'POST',
            headers: backendHeaders,
            body: JSON.stringify(payload)
        });
        const text = await response.text();
        const data = text ? JSON.parse(text) : {};

        context.res = {
            status: response.status,
            headers: { 'Content-Type': 'application/json' },
            body: data
        };
    } catch (error) {
        context.log.error('Error proxying CreateVM:', error);
        context.res = {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
            body: { status: 'error', message: 'Failed to reach backend service.' }
        };
    }
};

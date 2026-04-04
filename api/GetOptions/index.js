module.exports = async function (context, req) {
    const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:7071';
    const backendApiKey = process.env.BACKEND_API_KEY;
    const backendHeaders = backendApiKey ? { 'x-functions-key': backendApiKey } : {};

    try {
        const response = await fetch(`${backendUrl}/api/GetOptions`, { headers: backendHeaders });
        const text = await response.text();
        const data = text ? JSON.parse(text) : {};

        context.res = {
            status: response.status,
            headers: { 'Content-Type': 'application/json' },
            body: data
        };
    } catch (error) {
        context.log.error('Error proxying GetOptions:', error);
        context.res = {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
            body: { status: 'error', message: 'Failed to reach backend service.' }
        };
    }
};

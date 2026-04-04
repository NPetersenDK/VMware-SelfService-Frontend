module.exports = async function (context, req) {
    const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:7071';
    const backendApiKey = process.env.BACKEND_API_KEY;
    const backendHeaders = backendApiKey ? { 'x-functions-key': backendApiKey } : {};

    try {
        const response = await fetch(`${backendUrl}/api/ping`, { headers: backendHeaders });
        const data = await response.text();

        context.res = {
            status: response.status,
            headers: { 'Content-Type': 'text/plain' },
            body: data
        };
    } catch (error) {
        context.log.error('Error proxying ping:', error);
        context.res = {
            status: 502,
            headers: { 'Content-Type': 'text/plain' },
            body: 'Backend unreachable'
        };
    }
};

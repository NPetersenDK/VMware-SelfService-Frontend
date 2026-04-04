const { getUserEmail, getClientPrincipal } = require('../shared/auth');

module.exports = async function (context, req) {
    const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:7071';

    // Debug: log all headers to trace auth issues
    context.log('ListVMs - headers:', JSON.stringify(req.headers));

    const principal = getClientPrincipal(req);
    context.log('ListVMs - clientPrincipal:', JSON.stringify(principal));

    // Always filter by the authenticated user's email — cannot be manipulated
    const responsible = getUserEmail(req);
    context.log('ListVMs - resolved responsible:', responsible);

    if (!responsible) {
        context.res = {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
            body: { status: 'error', message: 'Could not determine authenticated user. No x-ms-client-principal header found.' }
        };
        return;
    }

    const queryString = `?responsible=${encodeURIComponent(responsible)}`;

    const backendApiKey = process.env.BACKEND_API_KEY;
    const backendHeaders = backendApiKey ? { 'x-functions-key': backendApiKey } : {};

    try {
        context.log(`ListVMs - proxying to: ${backendUrl}/api/ListVMs${queryString}`);
        const response = await fetch(`${backendUrl}/api/ListVMs${queryString}`, { headers: backendHeaders });
        const text = await response.text();
        const data = text ? JSON.parse(text) : {};

        context.res = {
            status: response.status,
            headers: { 'Content-Type': 'application/json' },
            body: data
        };
    } catch (error) {
        context.log.error('Error proxying ListVMs:', error);
        context.res = {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
            body: { status: 'error', message: 'Failed to reach backend service.' }
        };
    }
};

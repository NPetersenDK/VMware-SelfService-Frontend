module.exports = async function (context, req) {
    const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:7071';

    // Forward all query parameters
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(req.query || {})) {
        params.append(key, value);
    }
    const queryString = params.toString() ? `?${params.toString()}` : '';

    const fetchOptions = {
        method: req.method,
        headers: {
            'Content-Type': 'application/json',
            ...(process.env.BACKEND_API_KEY ? { 'x-functions-key': process.env.BACKEND_API_KEY } : {})
        }
    };

    if (req.method === 'POST' && req.body) {
        fetchOptions.body = JSON.stringify(req.body);
        context.log.info(`POST body: ${fetchOptions.body}`);
    }

    try {
        const url = `${backendUrl}/api/manage-config${queryString}`;
        context.log.info(`Proxying ${req.method} ${url}`);

        const response = await fetch(url, fetchOptions);
        const text = await response.text();
        context.log.info(`Backend responded ${response.status}: ${text.substring(0, 500)}`);

        let data;
        try {
            data = text ? JSON.parse(text) : [];
        } catch {
            data = { raw: text };
        }

        context.res = {
            status: response.status,
            headers: { 'Content-Type': 'application/json' },
            body: data
        };
    } catch (error) {
        context.log.error('Error proxying ManageConfig:', error.message);
        context.res = {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
            body: { status: 'error', message: `Failed to reach backend: ${error.message}` }
        };
    }
};

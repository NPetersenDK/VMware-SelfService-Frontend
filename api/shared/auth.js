// Extracts the authenticated user's email from the x-ms-client-principal header
// injected by Azure Static Web Apps. Cannot be manipulated by the end user.
function getUserEmail(req) {
    const header = req.headers['x-ms-client-principal'];
    if (!header) return null;

    try {
        const decoded = JSON.parse(Buffer.from(header, 'base64').toString('utf-8'));
        const claims = decoded.claims || [];
        const emailClaim = claims.find(c =>
            c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'
        );
        return emailClaim ? emailClaim.val : decoded.userDetails || null;
    } catch {
        return null;
    }
}

function getClientPrincipal(req) {
    const header = req.headers['x-ms-client-principal'];
    if (!header) return null;

    try {
        return JSON.parse(Buffer.from(header, 'base64').toString('utf-8'));
    } catch {
        return null;
    }
}

module.exports = { getUserEmail, getClientPrincipal };

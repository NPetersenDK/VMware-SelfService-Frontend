module.exports = async function (context, req) {
    const roles = [];
    const body = req.method === 'GET' ? {} : (req.body || {});

    if (body && Array.isArray(body.claims)) {
        for (const claim of body.claims) {
            if (claim.typ === 'roles' ||
                claim.typ === 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role') {
                roles.push(claim.val);
            }
        }
    }

    // Local dev fallback: SWA CLI uses Graph tokens which don't carry app role claims.
    // Set LOCAL_ADMIN_EMAILS in local.settings.json (comma-separated) to grant admin locally.
    if (roles.length === 0 && process.env.LOCAL_ADMIN_EMAILS) {
        const email =
            (body.claims || []).find(c => c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress')?.val
            || body.userDetails;

        if (email) {
            const adminEmails = process.env.LOCAL_ADMIN_EMAILS.split(',').map(e => e.trim().toLowerCase());
            if (adminEmails.includes(email.toLowerCase())) {
                roles.push('admin');
            }
        }
    }

    context.res = {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: { roles }
    };
};

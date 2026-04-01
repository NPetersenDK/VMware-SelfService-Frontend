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

    context.res = {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: { roles }
    };
};

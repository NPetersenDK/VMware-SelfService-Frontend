// profile.js — User authentication display for VMware Self-Service navbar

let cachedPrincipal = undefined;

async function fetchAuthMe() {
    const response = await fetch('/.auth/me');
    const data = await response.json();
    return data.clientPrincipal || null;
}

/**
 * Returns the current user's clientPrincipal object, or null if not authenticated.
 * Result is cached after the first fetch.
 */
async function getCurrentUser() {
    if (cachedPrincipal !== undefined) {
        return cachedPrincipal;
    }
    try {
        cachedPrincipal = await fetchAuthMe();
    } catch {
        cachedPrincipal = null;
    }
    return cachedPrincipal;
}

function getDisplayName(clientPrincipal) {
    const nameClaim = clientPrincipal.claims?.find(c => c.typ === 'name');
    return nameClaim?.val || clientPrincipal.userDetails || 'Bruger';
}

function renderAuthenticated(container, displayName, principal) {
    const isAdmin = principal.userRoles?.includes('admin') || false;
    const adminLink = isAdmin ? `
                <li><a class="dropdown-item" href="/admin/settings.html"><i class="fas fa-cog"></i> Settings</a></li>
                <li><hr class="dropdown-divider"></li>` : '';
    container.innerHTML = `
        <div class="dropdown">
            <a class="nav-link dropdown-toggle" href="#" role="button" id="userDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                <i class="fas fa-user-circle"></i> ${displayName}
            </a>
            <ul class="dropdown-menu dropdown-menu-end dropdown-menu-dark" aria-labelledby="userDropdown">
                ${adminLink}
                <li><a class="dropdown-item" href="/logout"><i class="fas fa-sign-out-alt"></i> Log ud</a></li>
            </ul>
        </div>`;
}

function renderLoginLink(container) {
    container.innerHTML = `<a class="nav-link" href="/login"><i class="fas fa-sign-in-alt"></i> Log ind</a>`;
}

/**
 * Initialise the user profile widget in the navbar.
 * Call on DOMContentLoaded or after the navbar has been injected.
 */
async function initUserProfile() {
    const container = document.getElementById('userProfile');
    if (!container) return;

    try {
        const principal = await getCurrentUser();
        if (principal) {
            renderAuthenticated(container, getDisplayName(principal), principal);
        } else {
            renderLoginLink(container);
        }
    } catch {
        renderLoginLink(container);
    }
}

document.addEventListener('DOMContentLoaded', initUserProfile);

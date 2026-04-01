/**
 * admin.js — CRUD logic for VMware Self-Service admin settings page.
 * Manages Templates, System Names, Clusters, and Networks via /api/AdminConfig.
 */

const API_BASE = '/api/manage-config';

// ── Generic helpers ──────────────────────────────────────────────────────────

async function apiGet(table) {
    const res = await fetch(`${API_BASE}?table=${table}`);
    if (!res.ok) throw new Error(`GET ${table} failed: ${res.status}`);
    return res.json();
}

async function apiAdd(table, entity) {
    const res = await fetch(`${API_BASE}?table=${table}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entity)
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `POST ${table} failed: ${res.status}`);
    }
    return res.json();
}

async function apiDelete(table, partitionKey, rowKey) {
    const params = new URLSearchParams({ table, partitionKey, rowKey });
    const res = await fetch(`${API_BASE}?${params}`, { method: 'DELETE' });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `DELETE ${table} failed: ${res.status}`);
    }
    return res.json();
}

function deleteBtn(onclick) {
    return `<button class="btn btn-sm btn-outline-danger" onclick="${onclick}"><i class="fas fa-trash"></i></button>`;
}

function showAlert(message, type = 'success') {
    const alertDiv = document.getElementById('admin-alert');
    if (!alertDiv) return;
    alertDiv.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>`;
}

// ── Templates ────────────────────────────────────────────────────────────────

async function loadTemplates() {
    const tbody = document.querySelector('#templates-table tbody');
    tbody.innerHTML = '<tr><td colspan="4" class="text-center">Loading...</td></tr>';
    try {
        const records = await apiGet('Templates');
        if (records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-muted">No templates configured.</td></tr>';
            return;
        }
        tbody.innerHTML = records.map(r => {
            const enabled = r.CloudInitEnabled === true || r.CloudInitEnabled === 'true';
            const badge = enabled
                ? `<span class="badge bg-success">Yes</span> <small class="text-muted" title="${r.CloudInitGistUrl || ''}">${r.CloudInitGistUrl ? '<i class="fas fa-link"></i>' : ''}</small>`
                : '<span class="badge bg-secondary">No</span>';
            return `<tr>
                <td>${r.DisplayName || ''}</td>
                <td><code>${r.Name || ''}</code></td>
                <td>${badge}</td>
                <td>${deleteBtn(`deleteTemplate('${r.PartitionKey}','${r.RowKey}')`)}</td>
            </tr>`;
        }).join('');
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-danger">${e.message}</td></tr>`;
    }
}

async function deleteTemplate(pk, rk) {
    if (!confirm('Delete this template?')) return;
    try {
        await apiDelete('Templates', pk, rk);
        loadTemplates();
    } catch (e) { showAlert(e.message, 'danger'); }
}

// ── System Names ─────────────────────────────────────────────────────────────

async function loadSystemNames() {
    const tbody = document.querySelector('#systemnames-table tbody');
    tbody.innerHTML = '<tr><td colspan="2" class="text-center">Loading...</td></tr>';
    try {
        const records = await apiGet('SystemNames');
        if (records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="2" class="text-muted">No system names configured.</td></tr>';
            return;
        }
        tbody.innerHTML = records.map(r =>
            `<tr>
                <td>${r.DisplayName || r.RowKey || ''}</td>
                <td>${deleteBtn(`deleteSystemName('${r.PartitionKey}','${r.RowKey}')`)}</td>
            </tr>`
        ).join('');
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="2" class="text-danger">${e.message}</td></tr>`;
    }
}

async function deleteSystemName(pk, rk) {
    if (!confirm('Delete this system name?')) return;
    try {
        await apiDelete('SystemNames', pk, rk);
        loadSystemNames();
    } catch (e) { showAlert(e.message, 'danger'); }
}

// ── Clusters ─────────────────────────────────────────────────────────────────

let cachedClusters = [];

async function loadClusters() {
    const tbody = document.querySelector('#clusters-table tbody');
    tbody.innerHTML = '<tr><td colspan="3" class="text-center">Loading...</td></tr>';
    try {
        const records = await apiGet('Clusters');
        cachedClusters = records;
        if (records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-muted">No clusters configured.</td></tr>';
        } else {
            tbody.innerHTML = records.map(r =>
                `<tr>
                    <td>${r.DisplayName || ''}</td>
                    <td><code>${r.Name || ''}</code></td>
                    <td>${deleteBtn(`deleteCluster('${r.PartitionKey}','${r.RowKey}')`)}</td>
                </tr>`
            ).join('');
        }
        // Update network form cluster dropdown
        updateNetworkClusterDropdown();
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="3" class="text-danger">${e.message}</td></tr>`;
    }
}

function updateNetworkClusterDropdown() {
    const select = document.getElementById('network-cluster-select');
    if (!select) return;
    select.innerHTML = '<option value="" selected disabled>Select cluster...</option>' +
        cachedClusters.map(c =>
            `<option value="${c.Name}">${c.DisplayName} (${c.Name})</option>`
        ).join('');
}

async function deleteCluster(pk, rk) {
    if (!confirm('Delete this cluster?')) return;
    try {
        await apiDelete('Clusters', pk, rk);
        loadClusters();
    } catch (e) { showAlert(e.message, 'danger'); }
}

// ── Networks ─────────────────────────────────────────────────────────────────

async function loadNetworks() {
    const tbody = document.querySelector('#networks-table tbody');
    tbody.innerHTML = '<tr><td colspan="4" class="text-center">Loading...</td></tr>';
    try {
        const records = await apiGet('Networks');
        if (records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-muted">No networks configured.</td></tr>';
            return;
        }
        tbody.innerHTML = records.map(r =>
            `<tr>
                <td>${r.DisplayName || ''}</td>
                <td><code>${r.Name || ''}</code></td>
                <td>${r.ClusterName || r.PartitionKey || ''}</td>
                <td>${deleteBtn(`deleteNetwork('${r.PartitionKey}','${r.RowKey}')`)}</td>
            </tr>`
        ).join('');
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-danger">${e.message}</td></tr>`;
    }
}

async function deleteNetwork(pk, rk) {
    if (!confirm('Delete this network?')) return;
    try {
        await apiDelete('Networks', pk, rk);
        loadNetworks();
    } catch (e) { showAlert(e.message, 'danger'); }
}

// ── Form handlers ────────────────────────────────────────────────────────────

function initForms() {
    // Templates
    document.getElementById('add-template-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const displayName = document.getElementById('template-display-name').value.trim();
        const name = document.getElementById('template-name').value.trim();
        const cloudInit = document.getElementById('template-cloudinit').checked;
        const gistUrl = document.getElementById('template-gist-url').value.trim();
        if (!displayName || !name) return;
        try {
            const entity = {
                PartitionKey: 'Template',
                RowKey: name,
                DisplayName: displayName,
                Name: name,
                CloudInitEnabled: cloudInit,
                CloudInitGistUrl: gistUrl || ''
            };
            await apiAdd('Templates', entity);
            e.target.reset();
            loadTemplates();
        } catch (err) { showAlert(err.message, 'danger'); }
    });

    // System Names
    document.getElementById('add-systemname-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('systemname-name').value.trim();
        if (!name) return;
        try {
            await apiAdd('SystemNames', {
                PartitionKey: 'SystemName',
                RowKey: name,
                DisplayName: name
            });
            e.target.reset();
            loadSystemNames();
        } catch (err) { showAlert(err.message, 'danger'); }
    });

    // Clusters
    document.getElementById('add-cluster-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const displayName = document.getElementById('cluster-display-name').value.trim();
        const name = document.getElementById('cluster-name').value.trim();
        if (!displayName || !name) return;
        try {
            await apiAdd('Clusters', {
                PartitionKey: 'Cluster',
                RowKey: name,
                DisplayName: displayName,
                Name: name
            });
            e.target.reset();
            loadClusters();
        } catch (err) { showAlert(err.message, 'danger'); }
    });

    // Networks
    document.getElementById('add-network-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const displayName = document.getElementById('network-display-name').value.trim();
        const name = document.getElementById('network-name').value.trim();
        const clusterName = document.getElementById('network-cluster-select').value;
        if (!displayName || !name || !clusterName) return;
        try {
            await apiAdd('Networks', {
                PartitionKey: clusterName,
                RowKey: name,
                DisplayName: displayName,
                Name: name,
                ClusterName: clusterName
            });
            e.target.reset();
            loadNetworks();
        } catch (err) { showAlert(err.message, 'danger'); }
    });
}

// ── Init ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    initForms();
    loadTemplates();
    loadSystemNames();
    loadClusters();
    loadNetworks();
});

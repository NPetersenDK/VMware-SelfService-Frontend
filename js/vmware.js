/**
 * vmware.js - VMware Self-Service Platform Frontend Logic
 */

let formOptions = null;

// Fetch dropdown options from backend
async function loadFormOptions() {
    try {
        const response = await fetch('/api/GetOptions');
        if (!response.ok) throw new Error('Failed to load options');
        formOptions = await response.json();
        renderCreateForm();
    } catch (error) {
        console.error('Error loading form options:', error);
        document.getElementById('createVmForm').innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Failed to load form options. Please try again later.
            </div>`;
    }
}

// Render the Create VM form using fetched options
function renderCreateForm() {
    if (!formOptions) return;

    const systemNameOptions = (formOptions.systemNames || []).map(name => 
        `<option value="${name}">${name}</option>`
    ).join('');

    const clusterOptions = (formOptions.clusters || []).map(c =>
        `<option value="${c.name}">${c.displayName}</option>`
    ).join('');

    const templateOptions = (formOptions.templates || []).map(t =>
        `<option value="${t.name}">${t.displayName}</option>`
    ).join('');

    document.getElementById('createVmForm').innerHTML = `
        <form id="vmForm" onsubmit="submitCreateVM(event)">
            <div class="mb-3">
                <label for="vmName" class="form-label">VM Name</label>
                <input type="text" class="form-control" id="vmName" name="vmName" 
                       maxlength="15" pattern="^[a-zA-Z0-9\\-]{1,15}$" required
                       placeholder="e.g. WEB-PROD-01">
                <div class="form-text">Max 15 characters. Letters, numbers, and hyphens only.</div>
            </div>

            <div class="mb-3">
                <label for="systemName" class="form-label">System Name</label>
                <select class="form-select" id="systemName" name="systemName" required>
                    <option value="" selected disabled>Select a system...</option>
                    ${systemNameOptions}
                </select>
                <div class="form-text">The system this VM belongs to.</div>
            </div>

            <div class="mb-3">
                <label for="cluster" class="form-label">Cluster</label>
                <select class="form-select" id="cluster" name="cluster" required onchange="updateNetworks()">
                    <option value="" selected disabled>Select a cluster...</option>
                    ${clusterOptions}
                </select>
                <div class="form-text">The vSphere cluster to deploy the VM in.</div>
            </div>

            <div class="mb-3">
                <label for="network" class="form-label">Network</label>
                <select class="form-select" id="network" name="network" required disabled>
                    <option value="" selected disabled>Select a cluster first...</option>
                </select>
                <div class="form-text">Available networks depend on the selected cluster.</div>
            </div>

            <div class="mb-3">
                <label for="template" class="form-label">Template</label>
                <select class="form-select" id="template" name="template" required>
                    <option value="" selected disabled>Select a template...</option>
                    ${templateOptions}
                </select>
                <div class="form-text">The vCenter template to deploy from.</div>
            </div>

            <div class="d-grid">
                <button type="submit" class="btn btn-primary" id="submitBtn">
                    <i class="fas fa-rocket"></i> Create VM
                </button>
            </div>
        </form>`;
}

// Update Network dropdown based on selected Cluster
function updateNetworks() {
    const clusterSelect = document.getElementById('cluster');
    const networkSelect = document.getElementById('network');
    const selectedCluster = clusterSelect.value;

    if (selectedCluster && formOptions && formOptions.networks && formOptions.networks[selectedCluster]) {
        const nets = formOptions.networks[selectedCluster];
        networkSelect.innerHTML = '<option value="" selected disabled>Select a network...</option>' +
            nets.map(n => `<option value="${n.name}">${n.displayName}</option>`).join('');
        networkSelect.disabled = false;
    } else {
        networkSelect.innerHTML = '<option value="" selected disabled>Select a cluster first...</option>';
        networkSelect.disabled = true;
    }
}

// Submit Create VM form
async function submitCreateVM(event) {
    event.preventDefault();
    const alertDiv = document.getElementById('createVmAlert');
    const submitBtn = document.getElementById('submitBtn');
    
    const payload = {
        vmName: document.getElementById('vmName').value.trim(),
        systemName: document.getElementById('systemName').value,
        cluster: document.getElementById('cluster').value,
        network: document.getElementById('network').value,
        template: document.getElementById('template').value
    };

    // Client-side validation
    if (payload.vmName.length > 15) {
        alertDiv.innerHTML = '<div class="alert alert-warning alert-dismissible fade show"><i class="fas fa-exclamation-triangle"></i> VM Name must be 15 characters or less.<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>';
        return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Creating VM...';
    alertDiv.innerHTML = '';

    try {
        const response = await fetch('/api/CreateVM', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (response.ok) {
            alertDiv.innerHTML = `
                <div class="alert alert-success alert-dismissible fade show">
                    <i class="fas fa-check-circle"></i> <strong>Success!</strong> VM "${payload.vmName}" has been created.
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>`;
            document.getElementById('vmForm').reset();
            updateNetworks();
        } else {
            alertDiv.innerHTML = `
                <div class="alert alert-danger alert-dismissible fade show">
                    <i class="fas fa-exclamation-circle"></i> <strong>Error:</strong> ${result.message || 'Failed to create VM.'}
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>`;
        }
    } catch (error) {
        console.error('Error creating VM:', error);
        alertDiv.innerHTML = `
            <div class="alert alert-danger alert-dismissible fade show">
                <i class="fas fa-exclamation-circle"></i> <strong>Error:</strong> Could not reach the server. Please try again later.
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>`;
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-rocket"></i> Create VM';
    }
}

// Load and display VM list
async function loadVMList() {
    const vmListDiv = document.getElementById('vmList');
    vmListDiv.innerHTML = `
        <div class="text-center my-4">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-2">Loading virtual machines...</p>
        </div>`;

    try {
        const response = await fetch('/api/ListVMs');
        if (!response.ok) throw new Error('Failed to load VMs');
        const data = await response.json();
        const vms = Array.isArray(data) ? data : (data ? [data] : []);

        if (vms.length === 0) {
            vmListDiv.innerHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i> No virtual machines found. Create one using the "Create VM" tab.
                </div>`;
            return;
        }

        const statusBadge = (status) => {
            const badges = {
                'Pending': 'bg-warning text-dark',
                'Deploying': 'bg-info text-dark',
                'Deployed': 'bg-success',
                'Failed': 'bg-danger'
            };
            const badgeClass = badges[status] || 'bg-secondary';
            return `<span class="badge ${badgeClass}">${status}</span>`;
        };

        let table = `
            <div class="table-responsive">
                <table class="table table-striped table-hover">
                    <thead class="table-dark">
                        <tr>
                            <th>VM Name</th>
                            <th>System Name</th>
                            <th>Cluster</th>
                            <th>Network</th>
                            <th>Template</th>
                            <th>Responsible</th>
                            <th>Status</th>
                            <th>Created</th>
                        </tr>
                    </thead>
                    <tbody>`;

        vms.forEach(vm => {
            const created = vm.CreatedAt ? new Date(vm.CreatedAt).toLocaleString() : '-';
            table += `
                <tr>
                    <td><strong>${vm.RowKey || '-'}</strong></td>
                    <td>${vm.SystemName || '-'}</td>
                    <td>${vm.Cluster || '-'}</td>
                    <td>${vm.Network || '-'}</td>
                    <td>${vm.TemplateName || '-'}</td>
                    <td>${vm.PartitionKey || '-'}</td>
                    <td>${statusBadge(vm.Status || 'Unknown')}</td>
                    <td>${created}</td>
                </tr>`;
        });

        table += '</tbody></table></div>';
        vmListDiv.innerHTML = table;

    } catch (error) {
        console.error('Error loading VMs:', error);
        vmListDiv.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Failed to load virtual machines. Please try again later.
            </div>`;
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    loadFormOptions();

    // Load VM list when tab is shown
    const listTab = document.querySelector('[data-bs-target="#tab-list"]');
    if (listTab) {
        listTab.addEventListener('shown.bs.tab', function() {
            loadVMList();
        });
    }
});

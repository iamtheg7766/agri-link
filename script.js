// Farm Management System JavaScript

// Initialize app
let crops = [];
let startDate = new Date('2024-01-01'); // Farm start date
let editingIndex = null; // Track which crop is being edited
let currentUser = null; // Logged-in user info

// Simple auth / landing-page handling
function initAuth() {
    const landing = document.getElementById('landingPage');
    const dashboard = document.getElementById('dashboard');
    const loginForm = document.getElementById('loginForm');
    const userPill = document.getElementById('userPill');
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userFarmDisplay = document.getElementById('userFarmDisplay');
    const logoutBtn = document.getElementById('logoutBtn');

    function applyAuthState() {
        if (!landing || !dashboard) return;

        if (currentUser) {
            landing.style.display = 'none';
            dashboard.style.display = 'block';
            if (userPill) {
                userPill.style.display = 'inline-flex';
            }
            if (userNameDisplay) {
                userNameDisplay.textContent = currentUser.name || 'Farmer';
            }
            if (userFarmDisplay) {
                userFarmDisplay.textContent = currentUser.farm ? currentUser.farm : '';
            }
        } else {
            landing.style.display = 'flex';
            dashboard.style.display = 'none';
            if (userPill) {
                userPill.style.display = 'none';
            }
        }
    }

    // Load user from localStorage if present
    const savedUser = localStorage.getItem('agriLinkUser');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
        } catch {
            currentUser = null;
        }
    }

    applyAuthState();

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('loginName').value.trim();
            const farm = document.getElementById('loginFarm').value.trim();
            const email = document.getElementById('loginEmail').value.trim();

            if (!name) {
                if (typeof showToast === 'function') {
                    showToast('Please enter your name to continue', 'error');
                }
                return;
            }

            currentUser = { name, farm, email };
            localStorage.setItem('agriLinkUser', JSON.stringify(currentUser));
            applyAuthState();

            if (typeof showToast === 'function') {
                showToast(`Welcome, ${name}!`, 'success');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('agriLinkUser');
            currentUser = null;
            applyAuthState();
            if (typeof showToast === 'function') {
                showToast('You have been logged out', 'success');
            }
        });
    }
}

// Load data from localStorage
function loadData() {
    const savedCrops = localStorage.getItem('farmCrops');
    const savedStartDate = localStorage.getItem('farmStartDate');
    
    if (savedCrops) {
        crops = JSON.parse(savedCrops);
        // Convert date strings back to Date objects, ensure cost exists
        crops.forEach(crop => {
            crop.plantingDate = new Date(crop.plantingDate);
            crop.harvestDate = new Date(crop.harvestDate);
            if (typeof crop.cost !== 'number') crop.cost = 0;
        });
    }
    
    if (savedStartDate) {
        startDate = new Date(savedStartDate);
    }
    
    updateLocationFilter();
    renderCrops();
    updateStats();
    updateRevenueChart();
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('farmCrops', JSON.stringify(crops));
    localStorage.setItem('farmStartDate', startDate.toISOString());
}

// Update time display
function updateTime() {
    const now = new Date();
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    };
    document.getElementById('timeDisplay').textContent = now.toLocaleString('en-US', options);
}

// Update time every second
setInterval(updateTime, 1000);
updateTime();

// Calculate days since start
function getDaysSinceStart() {
    const now = new Date();
    const diffTime = Math.abs(now - startDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

// Animate number update
function animateValue(element, start, end, duration, prefix = '', suffix = '', isDecimal = false) {
    if (isNaN(start) || isNaN(end)) {
        element.textContent = prefix + end + suffix;
        return;
    }
    
    const range = Math.abs(end - start);
    if (range === 0) {
        element.textContent = prefix + (isDecimal ? end.toFixed(1) : end) + suffix;
        return;
    }
    
    const increment = end > start ? 1 : -1;
    const stepTime = Math.max(10, Math.abs(Math.floor(duration / range)));
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            if (isDecimal) {
                element.textContent = prefix + end.toFixed(1) + suffix;
            } else {
                element.textContent = prefix + Math.round(end).toLocaleString('en-US') + suffix;
            }
            clearInterval(timer);
        } else {
            if (isDecimal) {
                element.textContent = prefix + current.toFixed(1) + suffix;
            } else {
                element.textContent = prefix + Math.round(current).toLocaleString('en-US') + suffix;
            }
        }
    }, stepTime);
}

// Update statistics with animation
function updateStats() {
    const totalRevenue = crops.reduce((sum, crop) => {
        return sum + (crop.price * crop.yield);
    }, 0);
    
    const totalAcres = crops.reduce((sum, crop) => {
        return sum + parseFloat(crop.acres);
    }, 0);
    
    const uniqueLocations = new Set(crops.map(crop => crop.location || 'Unknown')).size;
    const totalCost = crops.reduce((sum, crop) => sum + (parseFloat(crop.cost) || 0), 0);
    const netProfit = totalRevenue - totalCost;
    
    const revenueEl = document.getElementById('totalRevenue');
    const cropsEl = document.getElementById('activeCrops');
    const acresEl = document.getElementById('totalAcres');
    const locationsEl = document.getElementById('totalLocations');
    const costEl = document.getElementById('totalCost');
    const profitEl = document.getElementById('netProfit');
    
    const oldRevenue = parseFloat(revenueEl.textContent.replace(/[^0-9.]/g, '')) || 0;
    const oldCrops = parseInt(cropsEl.textContent) || 0;
    const oldAcres = parseFloat(acresEl.textContent) || 0;
    const oldLocations = parseInt(locationsEl.textContent) || 0;
    
    // Animate revenue
    if (Math.abs(totalRevenue - oldRevenue) > 1) {
        animateValue(revenueEl, oldRevenue, totalRevenue, 800, '$', '');
    } else {
        revenueEl.textContent = `$${totalRevenue.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    }
    
    // Animate crops count
    if (crops.length !== oldCrops) {
        animateValue(cropsEl, oldCrops, crops.length, 600, '', '', false);
    }
    
    // Animate acres
    if (Math.abs(totalAcres - oldAcres) > 0.1) {
        animateValue(acresEl, oldAcres, totalAcres, 600, '', '', true);
    } else {
        acresEl.textContent = totalAcres.toFixed(1);
    }
    
    // Animate locations
    if (uniqueLocations !== oldLocations) {
        animateValue(locationsEl, oldLocations, uniqueLocations, 600, '', '', false);
    }
    
    document.getElementById('daysSinceStart').textContent = getDaysSinceStart();
    
    costEl.textContent = `$${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    profitEl.textContent = `$${netProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const profitCard = document.querySelector('.stat-card-profit');
    if (profitCard) profitCard.classList.toggle('negative', netProfit < 0);
}

// Update location filter dropdown
function updateLocationFilter() {
    const locationFilter = document.getElementById('locationFilter');
    const currentValue = locationFilter.value;
    
    // Get unique locations from crops
    const locations = [...new Set(crops.map(crop => crop.location || 'Unknown'))].sort();
    
    // Clear existing options except "All Locations"
    locationFilter.innerHTML = '<option value="all">All Locations</option>';
    
    // Add location options
    locations.forEach(location => {
        const option = document.createElement('option');
        option.value = location;
        option.textContent = location;
        locationFilter.appendChild(option);
    });
    
    // Restore previous selection if it still exists
    if (currentValue && locations.includes(currentValue)) {
        locationFilter.value = currentValue;
    } else {
        locationFilter.value = 'all';
    }
}

// Toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast toast-${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Filter and sort crops
function getFilteredAndSortedCrops() {
    const searchQuery = document.getElementById('searchInput').value.toLowerCase();
    const locationFilter = document.getElementById('locationFilter').value;
    const typeFilter = document.getElementById('typeFilter').value;
    const sortBy = document.getElementById('sortSelect').value;
    
    let filtered = [...crops];
    
    // Search filter
    if (searchQuery) {
        filtered = filtered.filter(crop => 
            crop.name.toLowerCase().includes(searchQuery) ||
            crop.type.toLowerCase().includes(searchQuery) ||
            (crop.location || 'Unknown').toLowerCase().includes(searchQuery)
        );
    }
    
    // Location filter
    if (locationFilter !== 'all') {
        filtered = filtered.filter(crop => (crop.location || 'Unknown') === locationFilter);
    }
    
    // Type filter
    if (typeFilter !== 'all') {
        filtered = filtered.filter(crop => crop.type === typeFilter);
    }
    
    // Sort
    filtered.sort((a, b) => {
        switch(sortBy) {
            case 'revenue':
                return (b.price * b.yield) - (a.price * a.yield);
            case 'harvest':
                return a.harvestDate - b.harvestDate;
            case 'acres':
                return b.acres - a.acres;
            case 'name':
            default:
                return a.name.localeCompare(b.name);
        }
    });
    
    return filtered;
}

// Render crops
function renderCrops() {
    const cropsGrid = document.getElementById('cropsGrid');
    const filteredCrops = getFilteredAndSortedCrops();
    const resultsCountEl = document.getElementById('resultsCount');
    
    // Update results count
    const hasFilters = document.getElementById('searchInput').value || 
                      document.getElementById('locationFilter').value !== 'all' ||
                      document.getElementById('typeFilter').value !== 'all';
    
    if (hasFilters && crops.length > 0) {
        resultsCountEl.textContent = `Showing ${filteredCrops.length} of ${crops.length} crops`;
        resultsCountEl.style.display = 'block';
    } else {
        resultsCountEl.style.display = 'none';
    }
    
    if (filteredCrops.length === 0) {
        cropsGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <div class="empty-state-icon">🌾</div>
                <div class="empty-state-text">${crops.length === 0 ? 'No crops added yet' : hasFilters ? 'No crops match your filters' : 'No crops found'}</div>
                <p>${crops.length === 0 ? 'Click "Add Crop" to get started!' : hasFilters ? 'Try adjusting your search or filters.' : 'Try selecting different filters or add more crops.'}</p>
            </div>
        `;
        return;
    }
    
    // Map filtered crops to their original indices
    const cropIndices = filteredCrops.map(crop => crops.indexOf(crop));
    
    cropsGrid.innerHTML = filteredCrops.map((crop, filteredIndex) => {
        const originalIndex = cropIndices[filteredIndex];
        const revenue = crop.price * crop.yield;
        const cost = parseFloat(crop.cost) || 0;
        const profit = revenue - cost;
        const daysUntilHarvest = Math.ceil((crop.harvestDate - new Date()) / (1000 * 60 * 60 * 24));
        const daysSincePlanting = Math.ceil((new Date() - crop.plantingDate) / (1000 * 60 * 60 * 24));
        const location = crop.location || 'Unknown';
        
        return `
            <div class="crop-card" style="animation: fadeInUp 0.4s ease-out ${filteredIndex * 0.05}s backwards">
                <div class="crop-header">
                    <div class="crop-name">${crop.name}</div>
                    <div class="crop-type">${crop.type}</div>
                </div>
                <div class="crop-location">
                    <span class="crop-location-icon">📍</span>
                    <span class="crop-location-text">${location}</span>
                </div>
                <div class="crop-details">
                    <div class="crop-detail-item">
                        <span class="crop-detail-label">Acres</span>
                        <span class="crop-detail-value">${crop.acres}</span>
                    </div>
                    <div class="crop-detail-item">
                        <span class="crop-detail-label">Price/Unit</span>
                        <span class="crop-detail-value">$${crop.price.toFixed(2)}</span>
                    </div>
                    <div class="crop-detail-item">
                        <span class="crop-detail-label">Expected Yield</span>
                        <span class="crop-detail-value">${crop.yield.toLocaleString()}</span>
                    </div>
                    <div class="crop-detail-item">
                        <span class="crop-detail-label">Days Since Planting</span>
                        <span class="crop-detail-value">${daysSincePlanting}</span>
                    </div>
                </div>
                <div class="crop-cost-revenue-row">
                    <div class="crop-cost-box">
                        <div class="crop-cost-label">Cost</div>
                        <div class="crop-cost-value">$${cost.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                    </div>
                    <div class="crop-revenue">
                        <div class="crop-revenue-label">Revenue</div>
                        <div class="crop-revenue-value">$${revenue.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                    </div>
                    <div class="crop-profit-box ${profit >= 0 ? 'positive' : 'negative'}">
                        <div class="crop-profit-label">Net Profit</div>
                        <div class="crop-profit-value">$${profit.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                    </div>
                </div>
                <div class="crop-harvest-info">
                    <strong>Harvest:</strong> ${crop.harvestDate.toLocaleDateString()} 
                    <span class="harvest-status" style="color: ${daysUntilHarvest < 0 ? '#ef4444' : daysUntilHarvest < 30 ? '#f59e0b' : '#22c55e'}">
                        (${daysUntilHarvest < 0 ? 'Overdue' : daysUntilHarvest + ' days'})
                    </span>
                </div>
                <div class="crop-actions">
                    <button class="btn btn-edit" onclick="editCrop(${originalIndex})">✏️ Edit</button>
                    <button class="btn btn-danger" onclick="deleteCrop(${originalIndex})">🗑️ Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

// Edit crop
function editCrop(index) {
    editingIndex = index;
    const crop = crops[index];
    
    document.getElementById('modalTitle').textContent = 'Edit Crop';
    document.getElementById('submitBtn').textContent = 'Update Crop';
    
    document.getElementById('cropName').value = crop.name;
    document.getElementById('cropType').value = crop.type;
    document.getElementById('cropLocation').value = crop.location || '';
    document.getElementById('cropAcres').value = crop.acres;
    document.getElementById('cropPrice').value = crop.price;
    document.getElementById('cropYield').value = crop.yield;
    document.getElementById('cropCost').value = crop.cost ?? 0;
    document.getElementById('plantingDate').value = crop.plantingDate.toISOString().split('T')[0];
    document.getElementById('harvestDate').value = crop.harvestDate.toISOString().split('T')[0];
    
    modal.classList.add('show');
}

// Delete crop
function deleteCrop(index) {
    if (confirm('Are you sure you want to delete this crop?')) {
        const cropName = crops[index].name;
        crops.splice(index, 1);
        saveData();
        updateLocationFilter();
        renderCrops();
        updateStats();
        updateRevenueChart();
        showToast(`"${cropName}" deleted successfully`, 'success');
    }
}

// Modal handling
const modal = document.getElementById('cropModal');
const addCropBtn = document.getElementById('addCropBtn');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const cropForm = document.getElementById('cropForm');

addCropBtn.addEventListener('click', () => {
    editingIndex = null;
    document.getElementById('modalTitle').textContent = 'Add New Crop';
    document.getElementById('submitBtn').textContent = 'Add Crop';
    cropForm.reset();
    // Set today's date as default for planting date
    document.getElementById('plantingDate').valueAsDate = new Date();
    modal.classList.add('show');
});

closeModal.addEventListener('click', () => {
    modal.classList.remove('show');
    cropForm.reset();
    editingIndex = null;
});

cancelBtn.addEventListener('click', () => {
    modal.classList.remove('show');
    cropForm.reset();
    editingIndex = null;
});

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.classList.remove('show');
        cropForm.reset();
        editingIndex = null;
    }
});

// Form submission
cropForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const cropData = {
        name: document.getElementById('cropName').value.trim(),
        type: document.getElementById('cropType').value,
        location: document.getElementById('cropLocation').value.trim(),
        acres: parseFloat(document.getElementById('cropAcres').value),
        price: parseFloat(document.getElementById('cropPrice').value),
        yield: parseFloat(document.getElementById('cropYield').value),
        cost: parseFloat(document.getElementById('cropCost').value) || 0,
        plantingDate: new Date(document.getElementById('plantingDate').value),
        harvestDate: new Date(document.getElementById('harvestDate').value)
    };
    
    // Validation
    if (cropData.harvestDate <= cropData.plantingDate) {
        showToast('Harvest date must be after planting date', 'error');
        return;
    }
    
    if (editingIndex !== null) {
        // Update existing crop
        crops[editingIndex] = cropData;
        showToast(`"${cropData.name}" updated successfully`, 'success');
    } else {
        // Add new crop
        crops.push(cropData);
        showToast(`"${cropData.name}" added successfully`, 'success');
    }
    
    saveData();
    updateLocationFilter();
    renderCrops();
    updateStats();
    updateRevenueChart();
    
    modal.classList.remove('show');
    cropForm.reset();
    editingIndex = null;
});

// Search functionality
document.getElementById('searchInput').addEventListener('input', () => {
    const clearBtn = document.getElementById('clearSearch');
    clearBtn.style.display = document.getElementById('searchInput').value ? 'block' : 'none';
    renderCrops();
});

document.getElementById('clearSearch').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    document.getElementById('clearSearch').style.display = 'none';
    renderCrops();
});

// Filter and sort event listeners
document.getElementById('locationFilter').addEventListener('change', renderCrops);
document.getElementById('typeFilter').addEventListener('change', renderCrops);
document.getElementById('sortSelect').addEventListener('change', renderCrops);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('searchInput').focus();
    }
    // Escape to close modal
    if (e.key === 'Escape' && modal.classList.contains('show')) {
        modal.classList.remove('show');
        cropForm.reset();
        editingIndex = null;
    }
});

// Cost & Revenue chart (grouped bars per crop)
function updateRevenueChart() {
    const canvas = document.getElementById('revenueChart');
    const ctx = canvas.getContext('2d');
    const filter = document.getElementById('revenueFilter').value;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (crops.length === 0) {
        ctx.fillStyle = '#666';
        ctx.font = '18px Inter, Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Add crops to see cost & revenue graph', canvas.width / 2, canvas.height / 2);
        updateRevenueBreakdown([]);
        return;
    }
    
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    
    let filteredCrops = crops;
    const now = new Date();
    if (filter === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        filteredCrops = crops.filter(crop => crop.harvestDate >= monthStart);
    } else if (filter === 'week') {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        filteredCrops = crops.filter(crop => crop.harvestDate >= weekStart);
    }
    
    if (filteredCrops.length === 0) {
        ctx.fillStyle = '#666';
        ctx.font = '18px Inter, Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No data for selected period', canvas.width / 2, canvas.height / 2);
        updateRevenueBreakdown([]);
        return;
    }
    
    const costs = filteredCrops.map(crop => parseFloat(crop.cost) || 0);
    const revenues = filteredCrops.map(crop => crop.price * crop.yield);
    const profits = filteredCrops.map((crop, i) => revenues[i] - costs[i]);
    const maxVal = Math.max(...revenues, ...costs, ...profits.map(Math.abs));
    const minVal = Math.min(0, ...profits);
    const range = Math.max(maxVal - minVal, 1);
    
    const padding = { top: 30, right: 20, bottom: 50, left: 52 };
    const chartWidth = canvas.width - padding.left - padding.right;
    const chartHeight = canvas.height - padding.top - padding.bottom;
    const groupWidth = chartWidth / filteredCrops.length;
    const barGroupGap = 4;
    const barWidth = (groupWidth - barGroupGap * 2) / 3;
    
    const zeroY = padding.top + chartHeight - (Math.abs(minVal) / range) * chartHeight;
    
    filteredCrops.forEach((crop, index) => {
        const cost = costs[index];
        const revenue = revenues[index];
        const profit = profits[index];
        const baseX = padding.left + index * groupWidth + barGroupGap;
        
        // Cost bar (red/orange)
        const costHeight = (cost / range) * chartHeight;
        const costY = zeroY - costHeight;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(baseX, costY, barWidth, costHeight);
        
        // Revenue bar (green)
        const revHeight = (revenue / range) * chartHeight;
        const revY = zeroY - revHeight;
        const revGrad = ctx.createLinearGradient(0, revY, 0, zeroY);
        revGrad.addColorStop(0, '#22c55e');
        revGrad.addColorStop(1, '#16a34a');
        ctx.fillStyle = revGrad;
        ctx.fillRect(baseX + barWidth + barGroupGap, revY, barWidth, revHeight);
        
        // Profit bar (blue or red)
        const profitHeight = (Math.abs(profit) / range) * chartHeight;
        const profitY = profit >= 0 ? zeroY - profitHeight : zeroY;
        ctx.fillStyle = profit >= 0 ? '#3b82f6' : '#dc2626';
        ctx.fillRect(baseX + (barWidth + barGroupGap) * 2, profitY, barWidth, profitHeight);
        
        // Crop name at bottom
        ctx.fillStyle = '#374151';
        ctx.font = '11px Inter, Arial';
        ctx.textAlign = 'center';
        const name = crop.name.length > 10 ? crop.name.substring(0, 10) + '…' : crop.name;
        ctx.fillText(name, baseX + (barWidth + barGroupGap) * 1.5, canvas.height - padding.bottom + 18);
    });
    
    // Axes
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, padding.top + chartHeight);
    ctx.lineTo(canvas.width - padding.right, padding.top + chartHeight);
    ctx.stroke();
    
    if (minVal < 0) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#d1d5db';
        ctx.beginPath();
        ctx.moveTo(padding.left, zeroY);
        ctx.lineTo(canvas.width - padding.right, zeroY);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    
    // Y-axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px Inter, Arial';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const val = minVal + (range * i / 5);
        const y = padding.top + chartHeight - (chartHeight * i / 5);
        ctx.fillText('$' + (val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val.toFixed(0)), padding.left - 8, y + 4);
    }
    
    updateRevenueBreakdown(filteredCrops);
}

// Update revenue breakdown (Cost | Revenue | Profit)
function updateRevenueBreakdown(filteredCrops) {
    const breakdown = document.getElementById('revenueBreakdown');
    
    if (filteredCrops.length === 0) {
        breakdown.innerHTML = '<p class="breakdown-empty">No cost or revenue data. Add crops and enter costs to see breakdown.</p>';
        return;
    }
    
    const sortedCrops = [...filteredCrops].sort((a, b) => (b.price * b.yield) - (a.price * a.yield));
    
    breakdown.innerHTML = `
        <div class="breakdown-header">
            <span class="breakdown-col-crop">Crop</span>
            <span class="breakdown-col-cost">Cost</span>
            <span class="breakdown-col-revenue">Revenue</span>
            <span class="breakdown-col-profit">Net Profit</span>
        </div>
        ${sortedCrops.map(crop => {
            const revenue = crop.price * crop.yield;
            const cost = parseFloat(crop.cost) || 0;
            const profit = revenue - cost;
            const location = crop.location || 'Unknown';
            return `
            <div class="breakdown-item breakdown-row">
                <span class="breakdown-col-crop breakdown-crop">${crop.name} <small>(${crop.type})</small> — ${location}</span>
                <span class="breakdown-col-cost breakdown-cost">$${cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span class="breakdown-col-revenue breakdown-amount">$${revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span class="breakdown-col-profit breakdown-profit ${profit >= 0 ? 'positive' : 'negative'}">$${profit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>`;
        }).join('')}
    `;
}

// Revenue filter change
document.getElementById('revenueFilter').addEventListener('change', updateRevenueChart);

// Location filter change
document.getElementById('locationFilter').addEventListener('change', () => {
    renderCrops();
});

// Initialize app
initAuth();
loadData();
updateLocationFilter();

// Add some sample data if no crops exist
if (crops.length === 0) {
    // Optionally add sample crops for demonstration
    // Uncomment the following lines to add sample data:
    /*
    crops = [
        {
            name: 'Corn',
            type: 'Grain',
            acres: 50,
            price: 5.50,
            yield: 15000,
            plantingDate: new Date('2024-04-15'),
            harvestDate: new Date('2024-10-01')
        },
        {
            name: 'Tomatoes',
            type: 'Vegetable',
            acres: 10,
            price: 2.25,
            yield: 8000,
            plantingDate: new Date('2024-05-01'),
            harvestDate: new Date('2024-08-15')
        },
        {
            name: 'Wheat',
            type: 'Grain',
            acres: 75,
            price: 6.00,
            yield: 20000,
            plantingDate: new Date('2024-03-20'),
            harvestDate: new Date('2024-07-30')
        }
    ];
    saveData();
    renderCrops();
    updateStats();
    updateRevenueChart();
    */
}

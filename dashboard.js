let filteredTasks = [...TASKS];
let currentPage = 1;
const PAGE_SIZE = 10;
let currentDetailView = 'priority';
let charts = {};

const catColors = {
    'منتهية': '#10b981',
    'قيد التنفيذ': '#0ea5e9',
    'قريبة من الانتهاء': '#f59e0b',
    'لم تبدأ': '#94a3b8',
    'متأخرة': '#ef4444'
};

const priorityColors = {
    'Very High': '#ef4444',
    'High': '#f59e0b',
    'Medium': '#0ea5e9',
    'Low': '#10b981',
    'Very Low': '#94a3b8'
};

const priorityLabels = {
    'Very High': 'مرتفعة جداً',
    'High': 'مرتفعة',
    'Medium': 'متوسطة',
    'Low': 'منخفضة',
    'Very Low': 'منخفضة جداً'
};

const statusColors = {
    'تم': '#10b981',
    'لم تبدأ': '#94a3b8',
    'التطوير': '#0ea5e9',
    'جمع المتطلبات والتحليل': '#8b5cf6',
    'الاختبار ومعالجة الملاحظات': '#f59e0b',
    'الاطلاق': '#06b6d4',
    'معلق': '#ef4444'
};

/* severityBadge and issue rendering moved to issues.html */

function init() {
    filterTasks();
    // Issues report moved to separate page: issues.html
    setTimeout(function() {
        setupCharts();
    }, 100);
}

function filterTasks() {
    var lajna = document.getElementById('filterLajna').value;
    var quarter = document.getElementById('filterQuarter').value;
    var dept = document.getElementById('filterDept').value;
    var cat = document.getElementById('filterCategory').value;
    var statusFilter = document.getElementById('filterStatus').value;
    var channelFilter = document.getElementById('filterChannel').value;
    var search = document.getElementById('searchInput').value.toLowerCase();

    filteredTasks = TASKS.filter(function(t) {
        if (lajna !== 'all' && t.lajna !== lajna) return false;
        if (quarter !== 'all' && t.quarter !== quarter) return false;
        if (dept !== 'all' && t.department !== dept) return false;
        if (cat !== 'all' && t.category !== cat) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (channelFilter !== 'all' && t.channel !== channelFilter) return false;
        if (search && !t.title.toLowerCase().includes(search)) return false;
        return true;
    });

    currentPage = 1;
    updateKPIs();
    renderTable();
    if (charts.category) updateCharts();
}

function updateKPIs() {
    var total = filteredTasks.length;
    var completed = filteredTasks.filter(function(t) { return t.category === 'منتهية'; }).length;
    var inprogress = filteredTasks.filter(function(t) { return t.category === 'قيد التنفيذ'; }).length;
    var notstarted = filteredTasks.filter(function(t) { return t.category === 'لم تبدأ'; }).length;
    var close = filteredTasks.filter(function(t) { return t.category === 'قريبة من الانتهاء'; }).length;
    var delayed = filteredTasks.filter(function(t) { return t.category === 'متأخرة'; }).length;

    document.getElementById('kpiTotal').textContent = total;
    document.getElementById('kpiCompleted').textContent = completed;
    document.getElementById('kpiCompletedPct').textContent = total ? Math.round(completed / total * 100) + '%' : '0%';
    document.getElementById('kpiInProgress').textContent = inprogress;
    document.getElementById('kpiInProgressPct').textContent = total ? Math.round(inprogress / total * 100) + '%' : '0%';
    document.getElementById('kpiClose').textContent = close;
    document.getElementById('kpiClosePct').textContent = total ? Math.round(close / total * 100) + '%' : '0%';
    document.getElementById('kpiNotStarted').textContent = notstarted;
    document.getElementById('kpiNotStartedPct').textContent = total ? Math.round(notstarted / total * 100) + '%' : '0%';
    document.getElementById('kpiDelayed').textContent = delayed;
    document.getElementById('kpiDelayedPct').textContent = total ? Math.round(delayed / total * 100) + '%' : '0%';

    var qCounts = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
    filteredTasks.forEach(function(t) { if (t.quarter) qCounts[t.quarter] = (qCounts[t.quarter] || 0) + 1; });
    document.getElementById('q1Count').textContent = qCounts.Q1 || 0;
    document.getElementById('q2Count').textContent = qCounts.Q2 || 0;
    document.getElementById('q3Count').textContent = qCounts.Q3 || 0;
    document.getElementById('q4Count').textContent = qCounts.Q4 || 0;
    document.getElementById('tasksCount').textContent = 'عرض ' + filteredTasks.length + ' مهمة';

    // Alert banner
    var banner = document.getElementById('alertBanner');
    var allDelayed = TASKS.filter(function(t) { return t.category === 'متأخرة'; }).length;
    if (allDelayed > 0 && banner) {
        banner.style.display = 'block';
        document.getElementById('alertDelayedCount').textContent = allDelayed;
    } else if (banner) {
        banner.style.display = 'none';
    }
}

function setupCharts() {
    if (typeof Chart === 'undefined') {
        console.error('Chart.js not loaded');
        return;
    }
    Chart.defaults.font.family = 'Tajawal';

    var catCtx = document.getElementById('categoryChart').getContext('2d');
    charts.category = new Chart(catCtx, {
        type: 'doughnut',
        data: { labels: [], datasets: [{ data: [], backgroundColor: [], borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { display: false } } }
    });

    var qCtx = document.getElementById('quarterChart').getContext('2d');
    charts.quarter = new Chart(qCtx, {
        type: 'bar',
        data: {
            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
            datasets: [{
                label: 'المهام',
                data: [0, 0, 0, 0],
                backgroundColor: ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 10 } } }
        }
    });

    var cCtx = document.getElementById('completionChart').getContext('2d');
    charts.completion = new Chart(cCtx, {
        type: 'line',
        data: {
            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
            datasets: [{
                label: '% الإنجاز',
                data: [0, 0, 0, 0],
                borderColor: '#10b981',
                backgroundColor: 'rgba(16,185,129,0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 6,
                pointBackgroundColor: '#10b981'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, max: 100, ticks: { callback: function(v) { return v + '%'; } } } }
        }
    });

    var dCtx = document.getElementById('departmentChart').getContext('2d');
    charts.department = new Chart(dCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'المهام',
                data: [],
                backgroundColor: ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true } }
        }
    });

    var deCtx = document.getElementById('detailChart').getContext('2d');
    charts.detail = new Chart(deCtx, {
        type: 'bar',
        data: { labels: [], datasets: [{ label: 'المهام', data: [], backgroundColor: [], borderRadius: 6 }] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
        }
    });

    updateCharts();
}

function updateCharts() {
    var cats = ['منتهية', 'قيد التنفيذ', 'قريبة من الانتهاء', 'لم تبدأ', 'متأخرة'];
    var catColorsArr = cats.map(function(c) { return catColors[c] || '#cbd5e1'; });
    var catData = cats.map(function(c) { return filteredTasks.filter(function(t) { return t.category === c; }).length; });
    charts.category.data.labels = cats;
    charts.category.data.datasets[0].data = catData;
    charts.category.data.datasets[0].backgroundColor = catColorsArr;
    charts.category.update();

    var legendHTML = cats.filter(function(c, i) { return catData[i] > 0; }).map(function(c) {
        return '<div class="flex items-center gap-1"><div class="w-2.5 h-2.5 rounded" style="background:' + (catColors[c]) + '"></div><span class="text-xs text-slate-500">' + c + '</span></div>';
    }).join('');
    document.getElementById('categoryLegend').innerHTML = legendHTML;

    var qData = ['Q1', 'Q2', 'Q3', 'Q4'].map(function(q) { return filteredTasks.filter(function(t) { return t.quarter === q; }).length; });
    charts.quarter.data.datasets[0].data = qData;
    charts.quarter.update();

    var compData = ['Q1', 'Q2', 'Q3', 'Q4'].map(function(q) {
        var vals = filteredTasks.filter(function(t) { return t.quarter === q && t.completed > 0; }).map(function(t) { return t.completed; });
        return vals.length ? Math.round(vals.reduce(function(a, b) { return a + b; }, 0) / vals.length) : 0;
    });
    charts.completion.data.datasets[0].data = compData;
    charts.completion.update();

    var depts = [];
    var deptSet = {};
    filteredTasks.forEach(function(t) { if (t.department) deptSet[t.department] = true; });
    depts = Object.keys(deptSet);
    charts.department.data.labels = depts;
    charts.department.data.datasets[0].data = depts.map(function(d) { return filteredTasks.filter(function(t) { return t.department === d; }).length; });
    charts.department.update();

    updateDetailChart();
}

function updateDetailChart() {
    if (currentDetailView === 'priority') {
        var priorities = ['Very High', 'High', 'Medium', 'Low', 'Very Low'];
        var pData = priorities.map(function(p) { return filteredTasks.filter(function(t) { return t.priority === p; }).length; });
        charts.detail.data.labels = priorities.map(function(p) { return priorityLabels[p] || p; });
        charts.detail.data.datasets[0].data = pData;
        charts.detail.data.datasets[0].backgroundColor = priorities.map(function(p) { return priorityColors[p] || '#94a3b8'; });
    } else {
        var statuses = ['تم', 'التطوير', 'جمع المتطلبات والتحليل', 'الاختبار ومعالجة الملاحظات', 'الاطلاق', 'لم تبدأ', 'معلق'];
        charts.detail.data.labels = statuses;
        charts.detail.data.datasets[0].data = statuses.map(function(s) { return filteredTasks.filter(function(t) { return t.status === s; }).length; });
        charts.detail.data.datasets[0].backgroundColor = statuses.map(function(s) { return statusColors[s] || '#94a3b8'; });
    }
    charts.detail.update();
}

function toggleDetailView(view) {
    currentDetailView = view;
    document.getElementById('btnPriority').className = view === 'priority' ? 'px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-white transition-colors' : 'px-3 py-1 rounded-lg text-xs font-bold bg-slate-200 text-slate-600 transition-colors';
    document.getElementById('btnStatus').className = view === 'status' ? 'px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-white transition-colors' : 'px-3 py-1 rounded-lg text-xs font-bold bg-slate-200 text-slate-600 transition-colors';
    updateDetailChart();
}

function getCategoryClass(cat) {
    var map = { 'منتهية': 'status-completed', 'قيد التنفيذ': 'status-inprogress', 'قريبة من الانتهاء': 'status-close', 'متأخرة': 'status-delayed', 'لم تبدأ': 'status-notstarted' };
    return map[cat] || 'status-other';
}

function getStatusClass(st) {
    var map = { 'تم': 'status-completed', 'التطوير': 'status-inprogress', 'الاختبار ومعالجة الملاحظات': 'status-close', 'الاطلاق': 'status-close', 'معلق': 'status-delayed', 'جمع المتطلبات والتحليل': 'status-notstarted', 'لم تبدأ': 'status-notstarted' };
    return map[st] || 'status-other';
}

function getPriorityClass(p) {
    var map = { 'Very High': 'priority-vh', 'High': 'priority-h', 'Medium': 'priority-m', 'Low': 'priority-l', 'Very Low': 'priority-vl' };
    return map[p] || 'priority-m';
}

function getPriorityLabel(p) {
    return priorityLabels[p] || p;
}

function renderTable() {
    var start = (currentPage - 1) * PAGE_SIZE;
    var pageTasks = filteredTasks.slice(start, start + PAGE_SIZE);
    var tbody = document.getElementById('tasksTableBody');
    tbody.innerHTML = pageTasks.map(function(t) {
        var progressColor = t.completed >= 90 ? 'bg-emerald-500' : t.completed >= 50 ? 'bg-blue-500' : t.completed > 0 ? 'bg-amber-500' : 'bg-slate-300';
        return '<tr class="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">' +
            '<td class="px-4 py-3 text-xs font-medium text-slate-400">' + t.id + '</td>' +
            '<td class="px-4 py-3"><p class="text-sm font-medium text-slate-900 max-w-[240px] truncate" title="' + t.title.replace(/"/g, '&quot;') + '">' + t.title + '</p></td>' +
            '<td class="px-4 py-3"><span class="text-xs px-2 py-0.5 rounded-full ' + getCategoryClass(t.category) + '">' + t.category + '</span></td>' +
            '<td class="px-4 py-3"><span class="text-xs px-2 py-0.5 rounded-full ' + getStatusClass(t.status) + '">' + t.status + '</span></td>' +
            '<td class="px-4 py-3 text-xs font-bold text-slate-600">' + t.quarter + '</td>' +
            '<td class="px-4 py-3"><span class="priority-badge ' + getPriorityClass(t.priority) + '">' + getPriorityLabel(t.priority) + '</span></td>' +
            '<td class="px-4 py-3 text-xs text-slate-600 max-w-[140px] truncate" title="' + t.department + '">' + t.department + '</td>' +
            '<td class="px-4 py-3"><div class="flex items-center gap-2"><div class="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full rounded-full ' + progressColor + '" style="width:' + t.completed + '%"></div></div><span class="text-xs font-bold text-slate-600">' + t.completed + '%</span></div></td>' +
            '<td class="px-4 py-3 text-xs text-slate-500">' + (t.end_date || '-') + '</td>' +
        '</tr>';
    }).join('');

    var totalPages = Math.ceil(filteredTasks.length / PAGE_SIZE);
    var pagHTML = '';
    if (totalPages > 1) {
        pagHTML += '<button onclick="goToPage(' + Math.max(1, currentPage - 1) + ')" class="w-8 h-8 rounded-lg ' + (currentPage === 1 ? 'bg-slate-100 text-slate-400' : 'bg-slate-200 text-slate-600 hover:bg-slate-300') + ' flex items-center justify-center text-xs font-bold transition-colors">&rsaquo;</button>';
        for (var p = 1; p <= totalPages; p++) {
            if (p === 1 || p === totalPages || (p >= currentPage - 1 && p <= currentPage + 1)) {
                pagHTML += '<button onclick="goToPage(' + p + ')" class="w-8 h-8 rounded-lg ' + (p === currentPage ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200') + ' flex items-center justify-center text-xs font-bold transition-colors">' + p + '</button>';
            } else if (p === currentPage - 2 || p === currentPage + 2) {
                pagHTML += '<span class="w-8 h-8 flex items-center justify-center text-xs text-slate-400">...</span>';
            }
        }
        pagHTML += '<button onclick="goToPage(' + Math.min(totalPages, currentPage + 1) + ')" class="w-8 h-8 rounded-lg ' + (currentPage === totalPages ? 'bg-slate-100 text-slate-400' : 'bg-slate-200 text-slate-600 hover:bg-slate-300') + ' flex items-center justify-center text-xs font-bold transition-colors">&lsaquo;</button>';
    }
    document.getElementById('pagination').innerHTML = pagHTML;
}

function goToPage(p) {
    currentPage = p;
    renderTable();
}

function resetFilters() {
    document.getElementById('filterLajna').value = 'لجنة التحول الرقمي';
    document.getElementById('filterQuarter').value = 'all';
    document.getElementById('filterDept').value = 'all';
    document.getElementById('filterCategory').value = 'all';
    document.getElementById('filterStatus').value = 'all';
    document.getElementById('filterChannel').value = 'all';
    document.getElementById('searchInput').value = '';
    filterTasks();
}

function exportToExcel() {
    var headers = ['الرقم', 'المهمة', 'الحالة', 'التصنيف', 'الربع', 'الأولوية', 'الإدارة', 'نسبة الإنجاز', 'تاريخ النهاية', 'القناة', 'نوع المهمة', 'المستفيد'];
    var rows = filteredTasks.map(function(t) {
        return [t.id, t.title, t.status, t.category, t.quarter, t.priority, t.department, t.completed + '%', t.end_date, t.channel, t.task_type, t.beneficiary];
    });
    var csv = '\uFEFF' + headers.join(',') + '\n' + rows.map(function(r) {
        return r.map(function(c) { return '"' + (c || '').replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'مهام_لجنة_التحول_الرقمي.csv';
    link.click();
}

/* ===== Modal ===== */
function toggleModal() {
    document.getElementById('categoryModal').classList.toggle('active');
}

function showDelayedOnly() {
    document.getElementById('filterCategory').value = 'متأخرة';
    document.getElementById('filterStatus').value = 'all';
    filterTasks();
}

window.addEventListener('DOMContentLoaded', init);

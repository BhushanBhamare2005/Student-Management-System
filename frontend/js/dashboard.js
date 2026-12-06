(() => {
  const state = { charts: [] };
  const palette = ['#1f6970', '#e69b68', '#8297ad', '#dc6c5d', '#a8b879', '#547f9e'];

  function destroyCharts() {
    state.charts.forEach((chart) => chart.destroy());
    state.charts = [];
  }

  function formatNumber(value) {
    return new Intl.NumberFormat().format(value || 0);
  }

  function monthLabels(data) {
    const now = new Date();
    const map = new Map(data.map((item) => [`${item.year}-${item.month}`, item.count]));
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
      return { label: date.toLocaleString(undefined, { month: 'short' }), count: map.get(`${date.getFullYear()}-${date.getMonth() + 1}`) || 0 };
    });
  }

  function chartOptions(legend = false) {
    return { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: legend, position: 'bottom', labels: { usePointStyle: true, boxWidth: 7, padding: 18, color: '#667983', font: { family: 'DM Sans', size: 11 } } }, tooltip: { backgroundColor: '#142d3b', padding: 10, titleFont: { family: 'DM Sans' }, bodyFont: { family: 'DM Sans' } } } };
  }

  function renderCharts(charts) {
    destroyCharts();
    if (!window.Chart) return;
    const department = document.getElementById('departmentChart');
    const gender = document.getElementById('genderChart');
    const years = document.getElementById('yearChart');
    const monthly = document.getElementById('monthlyChart');
    if (!department || !gender || !years || !monthly) return;

    state.charts.push(new Chart(department, { type: 'doughnut', data: { labels: charts.byDepartment.map((item) => item.label), datasets: [{ data: charts.byDepartment.map((item) => item.count), backgroundColor: palette, borderWidth: 0, hoverOffset: 5 }] }, options: { ...chartOptions(true), cutout: '72%' } }));
    state.charts.push(new Chart(gender, { type: 'pie', data: { labels: charts.byGender.map((item) => item.label), datasets: [{ data: charts.byGender.map((item) => item.count), backgroundColor: palette.slice(0, Math.max(charts.byGender.length, 1)), borderWidth: 2, borderColor: '#fff', hoverOffset: 5 }] }, options: chartOptions(true) }));
    state.charts.push(new Chart(years, { type: 'bar', data: { labels: charts.byAcademicYear.map((item) => item.label), datasets: [{ data: charts.byAcademicYear.map((item) => item.count), backgroundColor: '#1f6970', borderRadius: 5, maxBarThickness: 30 }] }, options: { ...chartOptions(), plugins: { ...chartOptions().plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { color: '#82919a' }, border: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0, color: '#82919a' }, grid: { color: '#edf0ed' }, border: { display: false } } } } }));
    const monthlyData = monthLabels(charts.monthlyAdmissions);
    state.charts.push(new Chart(monthly, { type: 'line', data: { labels: monthlyData.map((item) => item.label), datasets: [{ data: monthlyData.map((item) => item.count), borderColor: '#dc6c5d', backgroundColor: 'rgba(220,108,93,.12)', fill: true, tension: .36, pointRadius: 3, pointHoverRadius: 5, pointBackgroundColor: '#dc6c5d' }] }, options: { ...chartOptions(), plugins: { ...chartOptions().plugins, legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { color: '#82919a' }, border: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0, color: '#82919a' }, grid: { color: '#edf0ed' }, border: { display: false } } } } }));
  }

  function statCard(label, value, note, icon, tone) {
    return `<article class="stat-card"><span class="stat-icon ${tone}"><i class="${icon}"></i></span><span class="stat-label">${label}</span><strong class="stat-value">${value}</strong><span class="stat-note">${note}</span></article>`;
  }

  function studentRow(student) {
    const nameParts = (student.fullName || 'Student').split(' ');
    const initials = nameParts.slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    const photo = student.profilePhoto ? `<img src="${escapeHtml(student.profilePhoto)}" alt="">` : `<span>${escapeHtml(initials)}</span>`;
    return `<tr><td><div class="student-cell"><span class="student-avatar">${photo}</span><span><strong>${escapeHtml(student.fullName)}</strong><small>${escapeHtml(student.studentId)}</small></span></div></td><td>${escapeHtml(student.department?.name || '—')}</td><td>${escapeHtml(student.course || '—')}</td><td><span class="status-badge ${student.status === 'Active' ? 'status-active' : student.status === 'Inactive' ? 'status-inactive' : 'status-graduated'}"><i></i>${escapeHtml(student.status)}</span></td><td><button class="row-action" data-action="view" data-id="${student._id}" aria-label="View ${escapeHtml(student.fullName)}"><i class="fa-regular fa-eye"></i></button></td></tr>`;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  }

  async function loadDashboard() {
    const root = document.getElementById('viewRoot');
    root.innerHTML = '<div class="loading-panel"><span class="spinner"></span><span>Loading your campus overview…</span></div>';
    destroyCharts();
    try {
      const [statsResponse, studentsResponse] = await Promise.all([StudentAPI.stats(), StudentAPI.students({ limit: 5, sort: 'admissionDate', order: 'desc' })]);
      const { totals, charts } = statsResponse.data;
      document.getElementById('navStudentCount').textContent = formatNumber(totals.students);
      root.innerHTML = `
        <section class="page-heading"><div><p class="eyebrow">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</p><h1>Campus overview</h1><p class="page-subtitle">Here’s what’s happening across your student community.</p></div><div class="heading-actions"><button class="button button-secondary" id="exportQuick"><i class="fa-solid fa-arrow-down-to-line"></i> Export report</button><button class="button button-primary" id="addQuick"><i class="fa-solid fa-plus"></i> Add student</button></div></section>
        <section class="stat-grid">${statCard('Total students', formatNumber(totals.students), 'Enrolled records', 'fa-solid fa-users', 'icon-teal')}${statCard('Active students', formatNumber(totals.active), 'Currently enrolled', 'fa-solid fa-user-check', 'icon-green')}${statCard('Inactive students', formatNumber(totals.inactive), 'On inactive status', 'fa-solid fa-user-clock', 'icon-amber')}${statCard('Departments', formatNumber(totals.departments), 'Academic divisions', 'fa-solid fa-building-columns', 'icon-blue')}${statCard('Avg. attendance', `${totals.averageAttendance}%`, 'Across all records', 'fa-solid fa-calendar-check', 'icon-coral')}${statCard('New admissions', formatNumber(totals.newAdmissions), 'This month', 'fa-solid fa-arrow-trend-up', 'icon-lilac')}</section>
        <section class="chart-grid"><article class="panel chart-panel"><div class="panel-heading"><div><h2>Students by department</h2><p>Current enrollment distribution</p></div><span class="panel-menu"><i class="fa-solid fa-ellipsis"></i></span></div><div class="chart-area doughnut-area"><canvas id="departmentChart" aria-label="Students by department"></canvas><div class="chart-center"><strong>${formatNumber(totals.students)}</strong><span>students</span></div></div></article><article class="panel chart-panel"><div class="panel-heading"><div><h2>Students by academic year</h2><p>Enrollment across year groups</p></div><span class="chart-legend-dot">Students</span></div><div class="chart-area"><canvas id="yearChart" aria-label="Students by academic year"></canvas></div></article></section>
        <section class="chart-grid lower-charts"><article class="panel chart-panel"><div class="panel-heading"><div><h2>Admission trend</h2><p>Monthly admissions · last 12 months</p></div><span class="chart-legend-dot coral-dot">Admissions</span></div><div class="chart-area"><canvas id="monthlyChart" aria-label="Monthly admissions"></canvas></div></article><article class="panel chart-panel"><div class="panel-heading"><div><h2>Gender distribution</h2><p>Student profile breakdown</p></div></div><div class="chart-area gender-area"><canvas id="genderChart" aria-label="Gender distribution"></canvas></div></article></section>
        <section class="panel recent-panel"><div class="panel-heading"><div><h2>Recently added</h2><p>The latest student records in your campus</p></div><a class="text-link" href="#students">View all students <i class="fa-solid fa-arrow-right"></i></a></div><div class="table-wrap"><table class="data-table"><thead><tr><th>STUDENT</th><th>DEPARTMENT</th><th>COURSE</th><th>STATUS</th><th></th></tr></thead><tbody>${studentsResponse.data.length ? studentsResponse.data.map(studentRow).join('') : '<tr><td colspan="5"><div class="table-empty">No students yet. Add your first student to see records here.</div></td></tr>'}</tbody></table></div></section>`;
      renderCharts(charts);
      root.querySelector('#addQuick').addEventListener('click', () => window.openStudentForm());
      root.querySelector('#exportQuick').addEventListener('click', () => window.exportStudents());
      root.querySelectorAll('[data-action="view"]').forEach((button) => button.addEventListener('click', () => window.openStudentProfile(button.dataset.id)));
    } catch (error) {
      root.innerHTML = `<section class="error-state"><span class="error-symbol"><i class="fa-solid fa-plug-circle-xmark"></i></span><p class="eyebrow">CONNECTION NEEDED</p><h1>We can’t reach your records yet</h1><p>${escapeHtml(error.message)} Configure <code>DATABASE_URL</code> for Neon Postgres, then refresh.</p><button class="button button-primary" id="retryDashboard"><i class="fa-solid fa-rotate"></i> Try again</button></section>`;
      root.querySelector('#retryDashboard').addEventListener('click', loadDashboard);
    }
  }

  window.DashboardView = { load: loadDashboard, escapeHtml };
})();
(() => {
  const viewNames = { dashboard: 'Overview', students: 'All students', departments: 'Departments', courses: 'Courses', attendance: 'Attendance', reports: 'Reports', settings: 'Settings' };
  const root = document.getElementById('viewRoot');
  let connectionReady = false;
  let connectionKnown = false;

  function escapeHtml(value) { return window.DashboardView.escapeHtml(value); }

  function toast(message, type = 'success') {
    const region = document.getElementById('toastRegion');
    const item = document.createElement('div');
    item.className = `toast toast-${type}`;
    item.innerHTML = `<span class="toast-icon"><i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i></span><span>${escapeHtml(message)}</span><button aria-label="Dismiss notification"><i class="fa-solid fa-xmark"></i></button>`;
    region.appendChild(item);
    item.querySelector('button').addEventListener('click', () => item.remove());
    window.setTimeout(() => item.remove(), 4800);
  }

  function setConnection(ready) {
    connectionReady = ready;
    connectionKnown = true;
    const pill = document.getElementById('connectionStatus');
    pill.classList.toggle('connection-offline', !ready);
    pill.querySelector('span:last-child').textContent = ready ? 'Database connected' : 'Database offline';
    const settingsPill = document.getElementById('settingsConnection');
    if (settingsPill) {
      settingsPill.classList.toggle('connection-offline', !ready);
      settingsPill.querySelector('span:last-child').textContent = ready ? 'Connected' : 'Unavailable';
    }
  }

  async function checkConnection() {
    try { await StudentAPI.health(); setConnection(true); }
    catch { setConnection(false); }
  }

  async function loadDepartments() {
    try { return (await StudentAPI.departments()).data; }
    catch (error) { toast(error.message, 'error'); return []; }
  }

  function setActiveView(view) {
    document.querySelectorAll('[data-view]').forEach((link) => link.classList.toggle('active', link.dataset.view === view));
    document.getElementById('breadcrumbCurrent').textContent = viewNames[view] || 'Overview';
    document.getElementById('sidebar').classList.remove('sidebar-open');
  }

  async function renderDepartments() {
    root.innerHTML = '<div class="loading-panel"><span class="spinner"></span><span>Loading department records…</span></div>';
    try {
      const [departments, students] = await Promise.all([loadDepartments(), StudentAPI.students({ limit: 100 })]);
      root.innerHTML = `<section class="page-heading"><div><p class="eyebrow">ACADEMIC STRUCTURE</p><h1>Departments & courses</h1><p class="page-subtitle">Manage the divisions and courses available for student enrollment.</p></div><div class="heading-actions"><button class="button button-primary" id="addDepartment"><i class="fa-solid fa-plus"></i> Add department</button></div></section><section class="department-grid">${departments.length ? departments.map((department) => {
        const enrolled = students.data.filter((student) => String(student.department?._id) === String(department._id)).length;
        return `<article class="department-card"><div class="department-card-top"><span class="department-icon"><i class="fa-solid fa-building-columns"></i></span><span class="department-code">${escapeHtml(department.code)}</span></div><h2>${escapeHtml(department.name)}</h2><p>${escapeHtml(department.description || 'Academic department')}</p><div class="department-card-meta"><span><i class="fa-solid fa-users"></i> ${enrolled} students</span><span>${department.courses.length} courses</span></div><div class="course-list">${department.courses.map((course) => `<span>${escapeHtml(course)}</span>`).join('') || '<span>No courses added</span>'}</div></article>`;
      }).join('') : '<div class="empty-state"><span class="empty-icon"><i class="fa-solid fa-building-columns"></i></span><h2>No departments yet</h2><p>Add a department before registering students.</p><button class="button button-primary" id="addDepartmentEmpty"><i class="fa-solid fa-plus"></i> Add department</button></div>'}</section>`;
      const addButtons = root.querySelectorAll('#addDepartment, #addDepartmentEmpty');
      addButtons.forEach((button) => button.addEventListener('click', openDepartmentForm));
    } catch (error) { root.innerHTML = `<div class="error-inline">${escapeHtml(error.message)}</div>`; }
  }

  async function renderAttendance() {
    root.innerHTML = '<div class="loading-panel"><span class="spinner"></span><span>Loading attendance summary…</span></div>';
    try {
      const response = await StudentAPI.students({ limit: 100, sort: 'name', order: 'asc' });
      const average = response.data.length ? Math.round(response.data.reduce((sum, student) => sum + (student.attendanceRate || 0), 0) / response.data.length) : 0;
      root.innerHTML = `<section class="page-heading"><div><p class="eyebrow">ACADEMIC ENGAGEMENT</p><h1>Attendance</h1><p class="page-subtitle">Review recorded attendance summaries for enrolled students.</p></div></section><section class="attendance-summary"><article class="panel attendance-highlight"><span class="stat-icon icon-teal"><i class="fa-solid fa-calendar-check"></i></span><div><span class="stat-label">Average recorded attendance</span><strong>${average}%</strong><small>Based on ${response.pagination.total} student records</small></div></article><p class="inline-note"><i class="fa-solid fa-circle-info"></i> Attendance is stored as a percentage on each student profile; daily roll-call entry is not enabled in this build.</p></section><section class="panel list-panel"><div class="panel-heading"><div><h2>Student attendance</h2><p>Most recent percentage on each record</p></div><button class="button button-secondary" id="attendanceExport"><i class="fa-solid fa-arrow-down-to-line"></i> Export CSV</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>STUDENT</th><th>DEPARTMENT</th><th>ATTENDANCE</th><th>RECORD STATUS</th></tr></thead><tbody>${response.data.length ? response.data.map((student) => `<tr><td><div class="student-cell"><span class="student-avatar"><span>${escapeHtml(student.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase())}</span></span><span><strong>${escapeHtml(student.fullName)}</strong><small>${escapeHtml(student.studentId)}</small></span></div></td><td>${escapeHtml(student.department?.name || '—')}</td><td><div class="attendance-value"><span>${student.attendanceRate || 0}%</span><span class="attendance-track"><i style="width:${Math.min(student.attendanceRate || 0, 100)}%"></i></span></div></td><td><span class="status-badge ${student.status === 'Active' ? 'status-active' : student.status === 'Inactive' ? 'status-inactive' : 'status-graduated'}"><i></i>${escapeHtml(student.status)}</span></td></tr>`).join('') : '<tr><td colspan="4"><div class="table-empty">No student records available yet.</div></td></tr>'}</tbody></table></div></section>`;
      root.querySelector('#attendanceExport').addEventListener('click', () => exportStudents());
    } catch (error) { root.innerHTML = `<div class="error-inline">${escapeHtml(error.message)}</div>`; }
  }

  async function renderReports() {
    root.innerHTML = '<div class="loading-panel"><span class="spinner"></span><span>Preparing live report data…</span></div>';
    try {
      const [stats, students] = await Promise.all([StudentAPI.stats(), StudentAPI.students({ limit: 1 })]);
      const totals = stats.data.totals;
      root.innerHTML = `<section class="page-heading"><div><p class="eyebrow">CAMPUS INTELLIGENCE</p><h1>Reports</h1><p class="page-subtitle">Download current student records or review live enrollment totals.</p></div><div class="heading-actions"><button class="button button-primary" id="exportAll"><i class="fa-solid fa-file-csv"></i> Export student CSV</button></div></section><section class="report-metrics"><article class="panel report-metric"><span class="stat-label">Student records</span><strong>${totals.students}</strong></article><article class="panel report-metric"><span class="stat-label">Active enrollment</span><strong>${totals.active}</strong></article><article class="panel report-metric"><span class="stat-label">Average attendance</span><strong>${totals.averageAttendance}%</strong></article><article class="panel report-metric"><span class="stat-label">Admissions this month</span><strong>${totals.newAdmissions}</strong></article></section><section class="panel report-download"><span class="report-file"><i class="fa-solid fa-file-csv"></i></span><div><h2>Student directory export</h2><p>CSV generated from the current database records. ${students.pagination.total} records available.</p></div><button class="icon-button" id="exportAllIcon" aria-label="Download student CSV"><i class="fa-solid fa-arrow-down-to-line"></i></button></section>`;
      root.querySelector('#exportAll').addEventListener('click', exportStudents);
      root.querySelector('#exportAllIcon').addEventListener('click', exportStudents);
    } catch (error) { root.innerHTML = `<div class="error-inline">${escapeHtml(error.message)}</div>`; }
  }

  function renderSettings() {
    root.innerHTML = `<section class="page-heading"><div><p class="eyebrow">WORKSPACE PREFERENCES</p><h1>Settings</h1><p class="page-subtitle">Review this workspace’s API and database connection.</p></div></section><section class="panel settings-panel"><div class="settings-row"><span class="settings-icon"><i class="fa-solid fa-link"></i></span><div><h2>API endpoint</h2><p>Student and department requests are sent to this server.</p></div><code>${escapeHtml(StudentAPI.baseUrl)}</code></div><div class="settings-row"><span class="settings-icon"><i class="fa-solid fa-database"></i></span><div><h2>Database status</h2><p>Connection state reported by the backend health endpoint.</p></div><span class="connection-pill" id="settingsConnection"><span class="status-dot"></span><span>Checking</span></span></div><div class="settings-footer"><span class="inline-note"><i class="fa-solid fa-shield-halved"></i> Database credentials are only configured on the backend.</span><button class="button button-secondary" id="testConnection"><i class="fa-solid fa-plug"></i> Test connection</button></div></section>`;
    if (connectionKnown) setConnection(connectionReady);
    root.querySelector('#testConnection').addEventListener('click', async () => {
      const button = root.querySelector('#testConnection');
      button.disabled = true;
      try { await StudentAPI.health(); setConnection(true); root.querySelector('#settingsConnection').innerHTML = '<span class="status-dot"></span><span>Connected</span>'; toast('API and database are responding.'); }
      catch (error) { setConnection(false); root.querySelector('#settingsConnection').classList.add('connection-offline'); root.querySelector('#settingsConnection').innerHTML = '<span class="status-dot"></span><span>Unavailable</span>'; toast(error.message, 'error'); }
      finally { button.disabled = false; }
    });
  }

  async function renderView() {
    const view = location.hash.replace(/^#/, '') || 'dashboard';
    setActiveView(viewNames[view] ? view : 'dashboard');
    const active = viewNames[view] ? view : 'dashboard';
    if (active === 'dashboard') return window.DashboardView.load();
    if (active === 'students') return window.renderStudents();
    if (active === 'departments' || active === 'courses') return renderDepartments();
    if (active === 'attendance') return renderAttendance();
    if (active === 'reports') return renderReports();
    return renderSettings();
  }

  async function openDepartmentForm() {
    const modalRoot = document.getElementById('modalRoot');
    modalRoot.innerHTML = `<div class="modal-backdrop" data-dismiss="true"><section class="modal-card modal-small" role="dialog" aria-modal="true" aria-labelledby="departmentTitle"><div class="modal-heading"><div><p class="eyebrow">ACADEMIC STRUCTURE</p><h2 id="departmentTitle">Add department</h2></div><button type="button" class="icon-button" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><form id="departmentForm" class="student-form"><div class="form-grid"><label class="field"><span>Department name <b>*</b></span><input name="name" required maxlength="80" placeholder="e.g. School of Computing"></label><label class="field"><span>Department code <b>*</b></span><input name="code" required maxlength="12" placeholder="e.g. COMP"></label><label class="field field-wide"><span>Description</span><textarea name="description" maxlength="500" rows="2" placeholder="A short description"></textarea></label><label class="field field-wide"><span>Courses <b>*</b></span><input name="courses" required placeholder="Separate course names with commas"><small class="field-help">At least one course is needed before student registration.</small></label></div><div class="form-actions"><button type="button" class="button button-secondary" data-close>Cancel</button><button type="submit" class="button button-primary"><i class="fa-solid fa-plus"></i> Create department</button></div></form></section></div>`;
    modalRoot.querySelectorAll('[data-close], [data-dismiss="true"]').forEach((element) => element.addEventListener('click', (event) => { if (event.target === element || element.hasAttribute('data-close')) modalRoot.innerHTML = ''; }));
    modalRoot.querySelector('#departmentForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      const body = Object.fromEntries(new FormData(form));
      body.courses = body.courses.split(',').map((course) => course.trim()).filter(Boolean);
      try { await StudentAPI.createDepartment(body); modalRoot.innerHTML = ''; toast('Department created successfully.'); await renderDepartments(); }
      catch (error) { showFormError(form, error); submit.disabled = false; }
    });
  }

  function showFormError(form, error) {
    const old = form.querySelector('.form-error-summary');
    if (old) old.remove();
    const issue = document.createElement('p');
    issue.className = 'form-error-summary';
    issue.textContent = error.errors?.length ? error.errors.map((item) => item.message).join(' ') : error.message;
    form.prepend(issue);
  }

  async function exportStudents() {
    try {
      const all = [];
      let page = 1;
      let pages = 1;
      do {
        const response = await StudentAPI.students({ page, limit: 100, sort: 'name', order: 'asc' });
        all.push(...response.data);
        pages = response.pagination.pages;
        page += 1;
      } while (page <= pages);
      const fields = ['studentId', 'fullName', 'email', 'mobile', 'gender', 'department', 'course', 'academicYear', 'semester', 'status', 'admissionDate', 'attendanceRate'];
      const quote = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
      const rows = [fields.join(','), ...all.map((student) => fields.map((field) => quote(field === 'department' ? student.department?.name : student[field])).join(','))];
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      link.download = `student-records-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast(`Exported ${all.length} student records.`);
    } catch (error) { toast(error.message, 'error'); }
  }

  document.querySelectorAll('[data-view]').forEach((link) => link.addEventListener('click', (event) => {
    if (event.currentTarget.tagName === 'BUTTON') return;
    event.preventDefault();
    location.hash = link.dataset.view;
  }));
  document.getElementById('navAddStudent').addEventListener('click', () => window.openStudentForm());
  document.getElementById('refreshButton').addEventListener('click', () => { checkConnection(); renderView(); });
  document.getElementById('mobileMenu').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('sidebar-open'));
  document.getElementById('adminMenu').addEventListener('click', () => toast('Administrator accounts are not configured in this build.', 'error'));
  document.getElementById('logoutButton').addEventListener('click', () => toast('Sign-in is not enabled. No administrator session is active.', 'error'));
  window.addEventListener('hashchange', renderView);
  window.appToast = toast;
  window.openDepartmentForm = openDepartmentForm;
  window.exportStudents = exportStudents;
  checkConnection();
  renderView();
})();
(() => {
  let searchTimer;
  let cachedDepartments = [];
  let currentFilters = { q: '', department: '', semester: '', academicYear: '', status: '', sort: 'admissionDate', order: 'desc', page: 1, limit: 10 };

  const escapeHtml = (value) => window.DashboardView.escapeHtml(value);
  const initials = (name) => String(name || 'Student').split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const statusClass = (status) => status === 'Active' ? 'status-active' : status === 'Inactive' ? 'status-inactive' : 'status-graduated';

  function avatar(student) {
    return `<span class="student-avatar">${student.profilePhoto ? `<img src="${escapeHtml(student.profilePhoto)}" alt="">` : `<span>${escapeHtml(initials(student.fullName))}</span>`}</span>`;
  }

  async function renderStudents() {
    const root = document.getElementById('viewRoot');
    root.innerHTML = '<div class="loading-panel"><span class="spinner"></span><span>Loading student records…</span></div>';
    try {
      cachedDepartments = await StudentAPI.departments().then((response) => response.data);
      const response = await StudentAPI.students(currentFilters);
      const rows = response.data.map((student) => `<tr><td><div class="student-cell">${avatar(student)}<span><strong>${escapeHtml(student.fullName)}</strong><small>${escapeHtml(student.studentId)}</small></span></div></td><td><span class="email-cell">${escapeHtml(student.email)}</span><small class="mobile-cell">${escapeHtml(student.mobile)}</small></td><td>${escapeHtml(student.department?.name || '—')}</td><td><span class="semester-tag">${escapeHtml(student.course)}<small>Semester ${student.semester}</small></span></td><td><span class="status-badge ${statusClass(student.status)}"><i></i>${escapeHtml(student.status)}</span></td><td><div class="row-actions"><button class="row-action" data-action="view" data-id="${student._id}" title="View profile" aria-label="View profile"><i class="fa-regular fa-eye"></i></button><button class="row-action" data-action="edit" data-id="${student._id}" title="Edit student" aria-label="Edit student"><i class="fa-solid fa-pen"></i></button><button class="row-action danger-action" data-action="delete" data-id="${student._id}" title="Delete student" aria-label="Delete student"><i class="fa-regular fa-trash-can"></i></button></div></td></tr>`).join('');
      const departmentOptions = cachedDepartments.map((department) => `<option value="${department._id}" ${currentFilters.department === department._id ? 'selected' : ''}>${escapeHtml(department.name)}</option>`).join('');
      root.innerHTML = `<section class="page-heading"><div><p class="eyebrow">STUDENT DIRECTORY</p><h1>All students <span class="heading-count">${response.pagination.total}</span></h1><p class="page-subtitle">Search, filter and manage student records across your campus.</p></div><div class="heading-actions"><button class="button button-secondary" id="exportStudentsButton"><i class="fa-solid fa-arrow-down-to-line"></i> Export CSV</button><button class="button button-primary" id="newStudentButton"><i class="fa-solid fa-plus"></i> Add student</button></div></section><section class="panel list-panel"><div class="filter-toolbar"><label class="search-field"><i class="fa-solid fa-magnifying-glass"></i><input id="studentSearch" type="search" value="${escapeHtml(currentFilters.q)}" placeholder="Search name, email or student ID"><kbd>/</kbd></label><select id="departmentFilter" aria-label="Filter by department"><option value="">All departments</option>${departmentOptions}</select><select id="semesterFilter" aria-label="Filter by semester"><option value="">All semesters</option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${String(currentFilters.semester) === String(i + 1) ? 'selected' : ''}>Semester ${i + 1}</option>`).join('')}</select><button class="filter-toggle" id="moreFilters"><i class="fa-solid fa-sliders"></i><span>More filters</span></button></div><div class="advanced-filters ${currentFilters.academicYear || currentFilters.status ? 'filters-open' : ''}" id="advancedFilters"><select id="yearFilter" aria-label="Filter by academic year"><option value="">All academic years</option>${Array.from({ length: 7 }, (_, i) => { const year = new Date().getFullYear() - 3 + i; const label = `${year}-${String(year + 1).slice(-2)}`; return `<option value="${label}" ${currentFilters.academicYear === label ? 'selected' : ''}>${label}</option>`; }).join('')}</select><select id="statusFilter" aria-label="Filter by enrollment status"><option value="">All statuses</option>${['Active', 'Inactive', 'Graduated'].map((status) => `<option ${currentFilters.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select><label class="sort-control"><i class="fa-solid fa-arrow-down-wide-short"></i><select id="sortFilter" aria-label="Sort student list"><option value="admissionDate" ${currentFilters.sort === 'admissionDate' ? 'selected' : ''}>Admission date</option><option value="name" ${currentFilters.sort === 'name' ? 'selected' : ''}>Name</option></select></label><button class="text-button" id="resetFilters">Reset filters</button></div><div class="list-meta"><span>Showing <strong>${response.data.length ? ((response.pagination.page - 1) * response.pagination.limit) + 1 : 0}–${Math.min(response.pagination.page * response.pagination.limit, response.pagination.total)}</strong> of <strong>${response.pagination.total}</strong> students</span><button class="icon-button table-refresh" id="refreshStudents" title="Refresh list" aria-label="Refresh list"><i class="fa-solid fa-rotate"></i></button></div><div class="table-wrap"><table class="data-table students-table"><thead><tr><th>STUDENT</th><th>EMAIL / PHONE</th><th>DEPARTMENT</th><th>COURSE / TERM</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${rows || `<tr><td colspan="6"><div class="empty-state table-empty-state"><span class="empty-icon"><i class="fa-solid fa-user-group"></i></span><h2>${response.pagination.total ? 'No matching students' : 'No student records yet'}</h2><p>${response.pagination.total ? 'Try adjusting your search or filters.' : 'Add a student to start building your directory.'}</p>${response.pagination.total ? '<button class="button button-secondary" id="emptyReset">Reset filters</button>' : '<button class="button button-primary" id="emptyAdd"><i class="fa-solid fa-plus"></i> Add student</button>'}</div></td></tr>`}</tbody></table></div><div class="pagination"><label>Rows per page <select id="pageSize"><option value="10" ${currentFilters.limit === 10 ? 'selected' : ''}>10</option><option value="20" ${currentFilters.limit === 20 ? 'selected' : ''}>20</option><option value="50" ${currentFilters.limit === 50 ? 'selected' : ''}>50</option></select></label><span>Page ${response.pagination.page} of ${Math.max(response.pagination.pages, 1)}</span><div class="pagination-buttons"><button class="icon-button" id="previousPage" aria-label="Previous page" ${response.pagination.page <= 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button><button class="icon-button" id="nextPage" aria-label="Next page" ${response.pagination.page >= response.pagination.pages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button></div></div></section>`;
      bindListEvents(root);
    } catch (error) {
      root.innerHTML = `<section class="error-state"><span class="error-symbol"><i class="fa-solid fa-plug-circle-xmark"></i></span><p class="eyebrow">CONNECTION NEEDED</p><h1>Student records are unavailable</h1><p>${escapeHtml(error.message)}</p><button class="button button-primary" id="retryList"><i class="fa-solid fa-rotate"></i> Try again</button></section>`;
      root.querySelector('#retryList').addEventListener('click', renderStudents);
    }
  }

  function bindListEvents(root) {
    root.querySelector('#newStudentButton').addEventListener('click', () => openStudentForm());
    root.querySelector('#exportStudentsButton').addEventListener('click', window.exportStudents);
    root.querySelector('#refreshStudents').addEventListener('click', renderStudents);
    root.querySelector('#moreFilters').addEventListener('click', () => root.querySelector('#advancedFilters').classList.toggle('filters-open'));
    root.querySelector('#studentSearch').addEventListener('input', (event) => {
      window.clearTimeout(searchTimer);
      const value = event.target.value;
      searchTimer = window.setTimeout(() => { currentFilters.q = value.trim(); currentFilters.page = 1; renderStudents(); }, 280);
    });
    [['departmentFilter', 'department'], ['semesterFilter', 'semester'], ['yearFilter', 'academicYear'], ['statusFilter', 'status'], ['sortFilter', 'sort']].forEach(([id, key]) => {
      root.querySelector(`#${id}`).addEventListener('change', (event) => { currentFilters[key] = event.target.value; currentFilters.page = 1; renderStudents(); });
    });
    root.querySelector('#resetFilters').addEventListener('click', resetFilters);
    root.querySelector('#pageSize').addEventListener('change', (event) => { currentFilters.limit = Number(event.target.value); currentFilters.page = 1; renderStudents(); });
    root.querySelector('#previousPage').addEventListener('click', () => { currentFilters.page -= 1; renderStudents(); });
    root.querySelector('#nextPage').addEventListener('click', () => { currentFilters.page += 1; renderStudents(); });
    root.querySelector('#emptyReset')?.addEventListener('click', resetFilters);
    root.querySelector('#emptyAdd')?.addEventListener('click', () => openStudentForm());
    root.querySelectorAll('[data-action]').forEach((button) => button.addEventListener('click', () => {
      if (button.dataset.action === 'view') openStudentProfile(button.dataset.id);
      if (button.dataset.action === 'edit') openStudentForm(button.dataset.id);
      if (button.dataset.action === 'delete') confirmDelete(button.dataset.id);
    }));
  }

  function resetFilters() {
    currentFilters = { q: '', department: '', semester: '', academicYear: '', status: '', sort: 'admissionDate', order: 'desc', page: 1, limit: currentFilters.limit };
    renderStudents();
  }

  async function openStudentForm(id) {
    const modalRoot = document.getElementById('modalRoot');
    modalRoot.innerHTML = '<div class="modal-backdrop"><div class="loading-panel modal-loading"><span class="spinner"></span><span>Preparing student form…</span></div></div>';
    try {
      const [departmentResponse, existingResponse] = await Promise.all([StudentAPI.departments(), id ? StudentAPI.getStudent(id) : Promise.resolve(null)]);
      const departments = departmentResponse.data;
      const student = existingResponse?.data;
      const courses = student ? departments.find((department) => department._id === (student.department?._id || student.department))?.courses || [] : [];
      const departmentOptions = departments.map((department) => `<option value="${department._id}" ${(student?.department?._id || student?.department) === department._id ? 'selected' : ''}>${escapeHtml(department.name)}</option>`).join('');
      modalRoot.innerHTML = `<div class="modal-backdrop" data-backdrop><section class="modal-card student-modal" role="dialog" aria-modal="true" aria-labelledby="studentFormTitle"><div class="modal-heading"><div><p class="eyebrow">STUDENT DIRECTORY</p><h2 id="studentFormTitle">${student ? 'Edit student' : 'Register a student'}</h2><p>${student ? `Editing ${escapeHtml(student.studentId)}` : 'Student ID will be generated automatically.'}</p></div><button type="button" class="icon-button" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><form id="studentForm" class="student-form" novalidate><div class="form-section-title"><span>01</span><div><strong>Personal information</strong><small>Identity and basic details</small></div></div><div class="form-grid"><label class="field"><span>Full name <b>*</b></span><input name="fullName" required maxlength="120" value="${escapeHtml(student?.fullName || '')}" placeholder="e.g. Amara Okafor"></label><label class="field"><span>Email address <b>*</b></span><input name="email" type="email" required maxlength="254" value="${escapeHtml(student?.email || '')}" placeholder="student@college.edu"></label><label class="field"><span>Mobile number <b>*</b></span><input name="mobile" type="tel" required value="${escapeHtml(student?.mobile || '')}" placeholder="+1 555 014 2260"></label><label class="field"><span>Gender <b>*</b></span><select name="gender" required><option value="">Select gender</option>${['Female', 'Male', 'Non-binary', 'Prefer not to say'].map((option) => `<option ${student?.gender === option ? 'selected' : ''}>${option}</option>`).join('')}</select></label><label class="field"><span>Date of birth <b>*</b></span><input name="dateOfBirth" type="date" required value="${student?.dateOfBirth ? new Date(student.dateOfBirth).toISOString().slice(0, 10) : ''}"></label><label class="field"><span>Profile photo</span><input name="profilePhotoFile" type="file" accept="image/*"><small class="field-help">Optional image, up to 600 KB${student?.profilePhoto ? ' · existing photo retained unless replaced' : ''}</small></label><label class="field field-wide"><span>Address <b>*</b></span><input name="address" required maxlength="250" value="${escapeHtml(student?.address || '')}" placeholder="Street address"></label><label class="field"><span>City <b>*</b></span><input name="city" required maxlength="80" value="${escapeHtml(student?.city || '')}"></label><label class="field"><span>State / region <b>*</b></span><input name="state" required maxlength="80" value="${escapeHtml(student?.state || '')}"></label><label class="field"><span>PIN / postal code <b>*</b></span><input name="pinCode" required value="${escapeHtml(student?.pinCode || '')}"></label></div><div class="form-section-title"><span>02</span><div><strong>Academic enrollment</strong><small>Department, course and status</small></div></div><div class="form-grid"><label class="field"><span>Department <b>*</b></span><select name="department" required><option value="">Select department</option>${departmentOptions}</select></label><label class="field"><span>Course <b>*</b></span><select name="course" required><option value="">${departments.length ? 'Select course' : 'Add a department first'}</option>${courses.map((course) => `<option ${student?.course === course ? 'selected' : ''}>${escapeHtml(course)}</option>`).join('')}</select></label><label class="field"><span>Academic year <b>*</b></span><input name="academicYear" required pattern="\\d{4}-\\d{2,4}" value="${escapeHtml(student?.academicYear || `${new Date().getFullYear()}-${String(new Date().getFullYear() + 1).slice(-2)}`)}" placeholder="2025-26"></label><label class="field"><span>Semester <b>*</b></span><select name="semester" required><option value="">Select semester</option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${Number(student?.semester) === i + 1 ? 'selected' : ''}>Semester ${i + 1}</option>`).join('')}</select></label><label class="field"><span>Admission date <b>*</b></span><input name="admissionDate" type="date" required value="${student?.admissionDate ? new Date(student.admissionDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)}"></label><label class="field"><span>Enrollment status <b>*</b></span><select name="status" required>${['Active', 'Inactive', 'Graduated'].map((option) => `<option ${student?.status === option || (!student && option === 'Active') ? 'selected' : ''}>${option}</option>`).join('')}</select></label><label class="field"><span>Attendance rate (%)</span><input name="attendanceRate" type="number" min="0" max="100" value="${student?.attendanceRate ?? 0}"><small class="field-help">Used in dashboard attendance summaries.</small></label></div><div class="form-section-title"><span>03</span><div><strong>Family & emergency contacts</strong><small>For important campus communication</small></div></div><div class="form-grid"><label class="field"><span>Parent / guardian name <b>*</b></span><input name="parentName" required maxlength="120" value="${escapeHtml(student?.parentName || '')}"></label><label class="field"><span>Parent / guardian contact <b>*</b></span><input name="parentContact" type="tel" required value="${escapeHtml(student?.parentContact || '')}"></label><label class="field"><span>Emergency contact <b>*</b></span><input name="emergencyContact" type="tel" required value="${escapeHtml(student?.emergencyContact || '')}"></label></div><p class="form-required-note"><b>*</b> Required field</p><div class="form-actions"><button type="button" class="button button-secondary" data-close>Cancel</button><button type="submit" class="button button-primary"><i class="fa-solid ${student ? 'fa-check' : 'fa-user-plus'}"></i> ${student ? 'Save changes' : 'Create student'}</button></div></form></section></div>`;
      bindModalClose(modalRoot);
      const form = modalRoot.querySelector('#studentForm');
      const departmentSelect = form.elements.department;
      departmentSelect.addEventListener('change', () => {
        const department = departments.find((item) => item._id === departmentSelect.value);
        const courseSelect = form.elements.course;
        courseSelect.innerHTML = `<option value="">Select course</option>${(department?.courses || []).map((course) => `<option>${escapeHtml(course)}</option>`).join('')}`;
      });
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        submit.innerHTML = '<span class="spinner spinner-small"></span> Saving…';
        try {
          const body = Object.fromEntries(new FormData(form));
          const photoFile = form.elements.profilePhotoFile.files[0];
          delete body.profilePhotoFile;
          if (photoFile) {
            if (photoFile.size > 600 * 1024) throw new Error('Profile photo must be 600 KB or smaller.');
            body.profilePhoto = await readFile(photoFile);
          } else if (student?.profilePhoto) body.profilePhoto = student.profilePhoto;
          body.semester = Number(body.semester);
          body.attendanceRate = Number(body.attendanceRate || 0);
          body.dateOfBirth = new Date(`${body.dateOfBirth}T00:00:00.000Z`).toISOString();
          body.admissionDate = new Date(`${body.admissionDate}T00:00:00.000Z`).toISOString();
          const response = student ? await StudentAPI.updateStudent(student._id, body) : await StudentAPI.createStudent(body);
          modalRoot.innerHTML = '';
          window.appToast(response.message);
          await renderStudents();
          if (location.hash !== '#students') location.hash = 'students';
          document.getElementById('navStudentCount').textContent = '…';
        } catch (error) {
          showFormError(form, error);
          submit.disabled = false;
          submit.innerHTML = `<i class="fa-solid ${student ? 'fa-check' : 'fa-user-plus'}"></i> ${student ? 'Save changes' : 'Create student'}`;
        }
      });
    } catch (error) {
      modalRoot.innerHTML = '';
      window.appToast(error.message, 'error');
    }
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the selected image.'));
      reader.readAsDataURL(file);
    });
  }

  function bindModalClose(modalRoot) {
    modalRoot.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => { modalRoot.innerHTML = ''; }));
    modalRoot.querySelector('[data-backdrop]')?.addEventListener('click', (event) => { if (event.target === event.currentTarget) modalRoot.innerHTML = ''; });
    document.addEventListener('keydown', function closeOnEscape(event) {
      if (event.key === 'Escape' && modalRoot.firstElementChild) { modalRoot.innerHTML = ''; document.removeEventListener('keydown', closeOnEscape); }
    }, { once: true });
  }

  async function openStudentProfile(id) {
    const modalRoot = document.getElementById('modalRoot');
    modalRoot.innerHTML = '<div class="modal-backdrop"><div class="loading-panel modal-loading"><span class="spinner"></span><span>Loading student profile…</span></div></div>';
    try {
      const response = await StudentAPI.getStudent(id);
      const student = response.data;
      const date = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : '—';
      modalRoot.innerHTML = `<div class="modal-backdrop" data-backdrop><section class="modal-card profile-modal" role="dialog" aria-modal="true" aria-labelledby="profileName"><div class="profile-banner"><button class="icon-button profile-close" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button><span class="profile-avatar">${student.profilePhoto ? `<img src="${escapeHtml(student.profilePhoto)}" alt="">` : escapeHtml(initials(student.fullName))}</span><div><p class="eyebrow">STUDENT PROFILE · ${escapeHtml(student.studentId)}</p><h2 id="profileName">${escapeHtml(student.fullName)}</h2><span class="status-badge ${statusClass(student.status)}"><i></i>${escapeHtml(student.status)}</span></div><button class="button button-primary profile-edit" id="profileEdit"><i class="fa-solid fa-pen"></i> Edit profile</button></div><div class="profile-content"><div class="profile-attendance"><span><i class="fa-solid fa-calendar-check"></i> Attendance summary</span><strong>${student.attendanceRate || 0}%</strong><div class="attendance-track"><i style="width:${Math.min(student.attendanceRate || 0, 100)}%"></i></div></div><section class="profile-section"><h3>Personal information</h3><div class="profile-details"><div><small>EMAIL ADDRESS</small><span>${escapeHtml(student.email)}</span></div><div><small>MOBILE NUMBER</small><span>${escapeHtml(student.mobile)}</span></div><div><small>GENDER</small><span>${escapeHtml(student.gender)}</span></div><div><small>DATE OF BIRTH</small><span>${date(student.dateOfBirth)}</span></div><div class="detail-wide"><small>HOME ADDRESS</small><span>${escapeHtml([student.address, student.city, student.state, student.pinCode].filter(Boolean).join(', '))}</span></div></div></section><section class="profile-section"><h3>Academic enrollment</h3><div class="profile-details"><div><small>DEPARTMENT</small><span>${escapeHtml(student.department?.name || '—')}</span></div><div><small>COURSE</small><span>${escapeHtml(student.course)}</span></div><div><small>ACADEMIC YEAR</small><span>${escapeHtml(student.academicYear)}</span></div><div><small>SEMESTER</small><span>${student.semester}</span></div><div><small>ADMISSION DATE</small><span>${date(student.admissionDate)}</span></div><div><small>RECORD CREATED</small><span>${date(student.createdAt)}</span></div></div></section><section class="profile-section"><h3>Family & emergency contacts</h3><div class="profile-details"><div><small>PARENT / GUARDIAN</small><span>${escapeHtml(student.parentName)}</span></div><div><small>GUARDIAN CONTACT</small><span>${escapeHtml(student.parentContact)}</span></div><div><small>EMERGENCY CONTACT</small><span>${escapeHtml(student.emergencyContact)}</span></div></div></section></div></section></div>`;
      bindModalClose(modalRoot);
      modalRoot.querySelector('#profileEdit').addEventListener('click', () => openStudentForm(id));
    } catch (error) { modalRoot.innerHTML = ''; window.appToast(error.message, 'error'); }
  }

  async function confirmDelete(id) {
    try {
      const response = await StudentAPI.getStudent(id);
      const student = response.data;
      const modalRoot = document.getElementById('modalRoot');
      modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal-card confirm-modal" role="alertdialog" aria-modal="true"><span class="confirm-icon"><i class="fa-regular fa-trash-can"></i></span><h2>Delete student record?</h2><p><strong>${escapeHtml(student.fullName)}</strong> (${escapeHtml(student.studentId)}) will be permanently removed. This can’t be undone.</p><div class="form-actions"><button class="button button-secondary" data-cancel>Keep record</button><button class="button button-danger" data-confirm><i class="fa-regular fa-trash-can"></i> Delete student</button></div></section></div>`;
      modalRoot.querySelector('[data-cancel]').addEventListener('click', () => { modalRoot.innerHTML = ''; });
      modalRoot.querySelector('[data-confirm]').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        button.disabled = true;
        try { const result = await StudentAPI.deleteStudent(id); modalRoot.innerHTML = ''; window.appToast(result.message); await renderStudents(); }
        catch (error) { window.appToast(error.message, 'error'); button.disabled = false; }
      });
    } catch (error) { window.appToast(error.message, 'error'); }
  }

  function showFormError(form, error) {
    form.querySelector('.form-error-summary')?.remove();
    const issue = document.createElement('p');
    issue.className = 'form-error-summary';
    issue.textContent = error.errors?.length ? error.errors.map((item) => item.message).join(' ') : error.message;
    form.prepend(issue);
  }

  window.renderStudents = renderStudents;
  window.openStudentForm = openStudentForm;
  window.openStudentProfile = openStudentProfile;
})();
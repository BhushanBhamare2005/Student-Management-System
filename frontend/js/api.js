(() => {
  const baseUrl = String(window.STUDENT_API_URL || window.location.origin).replace(/\/$/, '');

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers }
      });
    } catch (error) {
      throw new Error('Could not reach the API. Check the server and database connection.');
    }
    let payload;
    try { payload = await response.json(); } catch { payload = { message: 'The server returned an invalid response.' }; }
    if (!response.ok) {
      const issue = new Error(payload.message || `Request failed (${response.status}).`);
      issue.status = response.status;
      issue.errors = payload.errors || [];
      throw issue;
    }
    return payload;
  }

  function queryString(values) {
    const params = new URLSearchParams();
    Object.entries(values).forEach(([key, value]) => {
      if (value !== '' && value !== undefined && value !== null) params.set(key, value);
    });
    const query = params.toString();
    return query ? `?${query}` : '';
  }

  window.StudentAPI = {
    baseUrl,
    request,
    health: () => request('/api/health'),
    stats: () => request('/api/students/stats'),
    students: (filters = {}) => request(`/api/students${queryString(filters)}`),
    departments: () => request('/api/departments'),
    getStudent: (id) => request(`/api/students/${encodeURIComponent(id)}`),
    createStudent: (student) => request('/api/students', { method: 'POST', body: JSON.stringify(student) }),
    updateStudent: (id, student) => request(`/api/students/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(student) }),
    deleteStudent: (id) => request(`/api/students/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    createDepartment: (department) => request('/api/departments', { method: 'POST', body: JSON.stringify(department) })
  };
})();
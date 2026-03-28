const API_URL = 'http://127.0.0.1:8000';

// ============================================
// AUTHENTICATION LOGIC (index.html)
// ============================================
const authForm = document.getElementById('auth-form');
if (authForm) {
    let isRegisterMode = false;
    const toggleBtn = document.getElementById('toggle-register');
    const submitText = document.getElementById('btn-text');
    const subtitle = document.querySelector('.subtitle');
    const errorMsg = document.getElementById('error-message');

    // Password Visibility Toggle Logic
    const togglePassword = document.getElementById('toggle-password');
    const passwordInput = document.getElementById('password');

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            if (type === 'text') {
                togglePassword.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="eye-icon"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
            } else {
                togglePassword.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="eye-icon"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
            }
        });
    }

    toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        isRegisterMode = !isRegisterMode;
        if (isRegisterMode) {
            submitText.innerText = 'Create Account';
            subtitle.innerText = 'Register for access';
            toggleBtn.parentElement.innerHTML = 'Already have access? <a href="#" id="toggle-register">Sign In</a>';
        } else {
            submitText.innerText = 'Get Started';
            subtitle.innerText = 'Access your account to continue';
            toggleBtn.parentElement.innerHTML = 'New to Backend_assignment? <a href="#" id="toggle-register">Create Account</a>';
        }
        // Re-attach listener since DOM mutated
        document.getElementById('toggle-register').addEventListener('click', arguments.callee);
    });

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorMsg.innerText = '';
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        const loader = document.getElementById('btn-loader');
        submitText.style.display = 'none';
        loader.style.display = 'block';

        try {
            if (isRegisterMode) {
                // Register User
                const res = await fetch(`${API_URL}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password, role: 'admin' }) // Defaulting to admin for testing capabilities
                });

                if (!res.ok) {
                    const data = await res.json();
                    let errMsg = 'Registration failed';
                    if (Array.isArray(data.detail)) errMsg = data.detail[0].msg.replace('Value error, ', '');
                    else if (data.detail) errMsg = data.detail;
                    throw new Error(errMsg);
                }
                
                // Immediately login after registration
            } 
            
            // Login (OAuth2 form data expected)
            const formData = new URLSearchParams();
            formData.append('username', email); // OAuth2 expects username, not email
            formData.append('password', password);

            const loginRes = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            if (!loginRes.ok) throw new Error('Invalid credentials');

            const tokenData = await loginRes.json();
            
            // Critical Step: Store the JWT Token locally
            localStorage.setItem('token', tokenData.access_token);
            localStorage.setItem('userEmail', email);
            
            // Navigate to protected dashboard
            window.location.href = 'dashboard.html';

        } catch (err) {
            errorMsg.innerText = err.message;
        } finally {
            loader.style.display = 'none';
            submitText.style.display = 'block';
        }
    });

    // Auto-redirect if already logged in
    if(localStorage.getItem('token')) {
        window.location.href = 'dashboard.html';
    }
}

// ============================================
// DASHBOARD LOGIC (dashboard.html)
// ============================================
const tasksGrid = document.getElementById('tasks-grid');
if (tasksGrid) {
    const token = localStorage.getItem('token');
    
    // Protection: Kick out unauthenticated users
    if (!token) {
        window.location.href = 'index.html';
    }

    document.getElementById('user-display').innerText = `Agent: ${localStorage.getItem('userEmail')}`;

    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');
        window.location.href = 'index.html';
    });

    async function fetchTasks() {
        try {
            // CRITICAL: Send JWT token in Authorization Header
            const res = await fetch(`${API_URL}/tasks`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (res.status === 401) {
                // Token expired or invalid
                localStorage.clear();
                window.location.href = 'index.html';
                return;
            }

            const tasks = await res.json();
            renderTasks(tasks);
        } catch (err) {
            console.error(err);
        }
    }

    function renderTasks(tasks) {
        tasksGrid.innerHTML = '';
        if (tasks.length === 0) {
            tasksGrid.innerHTML = `<div class="glass-card"><p class="task-desc" style="text-align:center">No active tasks found in the secure log.</p></div>`;
            return;
        }

        tasks.forEach(task => {
            const el = document.createElement('div');
            el.className = 'glass-card';
            el.innerHTML = `
                <h3 class="task-title">${task.title}</h3>
                <p class="task-desc">${task.description || 'No additional data.'}</p>
                <div class="task-actions">
                    <button class="action-btn edit" onclick="editTask(${task.id}, '${task.title.replace(/'/g, "\\'")}', '${(task.description || '').replace(/'/g, "\\'")}')" title="Modify">✎</button>
                    <button class="action-btn del" onclick="deleteTask(${task.id})" title="Eradicate">✗</button>
                </div>
            `;
            tasksGrid.appendChild(el);
        });
    }

    // Creating Task
    const taskModal = document.getElementById('task-modal');
    const taskForm = document.getElementById('task-form');
    
    window.currentEditTaskId = null;
    const modalTitle = taskModal.querySelector('h3');
    const submitBtn = document.getElementById('submit-task-btn');

    window.openTaskModal = () => { 
        window.currentEditTaskId = null;
        modalTitle.innerText = "Establish New Task";
        submitBtn.innerText = "Create";
        taskForm.reset();
        taskModal.style.display = 'flex'; 
    }

    window.editTask = (id, title, desc) => {
        window.currentEditTaskId = id;
        document.getElementById('task-title').value = title;
        document.getElementById('task-desc').value = desc;
        modalTitle.innerText = "Modify Existing Task";
        submitBtn.innerText = "Update";
        taskModal.style.display = 'flex'; 
    }

    window.closeTaskModal = () => { 
        taskModal.style.display = 'none'; 
        taskForm.reset(); 
        window.currentEditTaskId = null;
    }
    
    document.getElementById('new-task-btn').addEventListener('click', openTaskModal);
    document.getElementById('close-modal-btn').addEventListener('click', closeTaskModal);

    taskForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('task-title').value;
        const description = document.getElementById('task-desc').value;

        try {
            const isUpdate = window.currentEditTaskId !== null;
            const url = isUpdate ? `${API_URL}/tasks/${window.currentEditTaskId}` : `${API_URL}/tasks`;
            const method = isUpdate ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ title, description })
            });

            if (res.ok) {
                closeTaskModal();
                fetchTasks();
            } else if (res.status === 401) {
                localStorage.clear();
                window.location.href = 'index.html';
            } else if (res.status === 403) {
                alert("Access Denied: You do not possess clearance (Admin) to modify secure logs.");
            } else {
                const data = await res.json();
                let errMsg = 'Failure communicating with server';
                if (Array.isArray(data.detail)) errMsg = data.detail[0].msg;
                else if (data.detail) errMsg = data.detail;
                alert("Error: " + errMsg);
            }
        } catch(err) {
            console.error(err);
        }
    });

    // Deleting Task (Admin only according to backend rules)
    window.deleteTask = async (id) => {
        if(!confirm("Permenently destroy this task log?")) return;
        
        try {
            const res = await fetch(`${API_URL}/tasks/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (res.ok) {
                fetchTasks();
            } else if (res.status === 403) {
                alert("Access Denied: You do not possess clearance (Admin) to delete secure logs.");
            }
        } catch(err) {
            console.error(err);
        }
    }

    // Init
    fetchTasks();
}

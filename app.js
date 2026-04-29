let data = JSON.parse(localStorage.getItem('kanban')) || {
  projects: [],
  users: []
};

let currentProjectId = null;

// ================= SAVE =================
function save() {
  localStorage.setItem('kanban', JSON.stringify(data));
  render();
}

// ================= PROJECTS =================
function addProject() {
  const name = document.getElementById('projectName').value.trim();

  if (!name) return alert('Nombre requerido');

  const exists = data.projects.some(p => p.name.toLowerCase() === name.toLowerCase());
  if (exists) return alert('Ese proyecto ya existe');

  const newProject = {
    id: Date.now(),
    name,
    tasks: []
  };

  data.projects.push(newProject);
  currentProjectId = newProject.id;

  save();
  document.getElementById('projectName').value = '';
}

function changeProject() {
  const select = document.getElementById('projectSelect');
  currentProjectId = Number(select.value);
  render();
}

function deleteProject() {
  if (!currentProjectId) {
    alert('No hay proyecto seleccionado');
    return;
  }

  const project = data.projects.find(p => p.id === currentProjectId);

  if (!confirm(`¿Eliminar el proyecto "${project.name}"?`)) return;

  data.projects = data.projects.filter(p => p.id !== currentProjectId);

  // cambiar al siguiente proyecto si existe
  if (data.projects.length > 0) {
    currentProjectId = data.projects[0].id;
  } else {
    currentProjectId = null;
  }

  save();
}

// ================= USERS =================
function addUser() {
  const name = document.getElementById('userName').value.trim();
  if (!name) return alert('Nombre requerido');

  data.users.push({ id: Date.now(), name });
  save();
}

function deleteUser(id) {
  if (!confirm('¿Eliminar usuario?')) return;

  data.users = data.users.filter(u => u.id !== id);

  data.projects.forEach(p => {
    p.tasks.forEach(t => {
      if (t.assigned == id) t.assigned = '';
    });
  });

  save();
}

// ================= TASKS =================
function addTask() {
  if (!currentProjectId) return alert('Selecciona un proyecto');

  const name = document.getElementById('taskName').value;
  const priority = document.getElementById('priority').value;
  const date = document.getElementById('date').value;
  const assigned = document.getElementById('assigned').value;

  if (!name || !date) return alert('Campos obligatorios');

  const project = data.projects.find(p => p.id === currentProjectId);

  project.tasks.push({
    id: Date.now(),
    name,
    priority,
    status: 'pendiente',
    date,
    assigned
  });

  save();
}

function editTask(id) {
  const project = data.projects.find(p => p.id === currentProjectId);
  const task = project.tasks.find(t => t.id === id);

  const newName = prompt('Editar nombre de la tarea:', task.name);
  if (!newName) return;

  const newPriority = prompt('Editar prioridad (alta, media, baja):', task.priority);
  if (!newPriority) return;

  const newStatus = prompt('Estado (pendiente, progreso, terminado):', task.status);
  if (!newStatus) return;

  task.name = newName;
  task.priority = newPriority;
  task.status = newStatus;

  save();
}

function deleteTask(id) {
  const project = data.projects.find(p => p.id === currentProjectId);
  project.tasks = project.tasks.filter(t => t.id !== id);
  save();
}

// ================= DRAG =================
function allowDrop(e) {
  e.preventDefault();
}

function drop(e, status) {
  const id = e.dataTransfer.getData('id');
  const project = data.projects.find(p => p.id === currentProjectId);
  const task = project.tasks.find(t => t.id == id);

  task.status = status;
  save();
}

// ================= RENDER =================
function render() {

  const allTasks = data.projects.flatMap(p => p.tasks || []);

  document.getElementById('totalProjects').textContent = data.projects.length;
  document.getElementById('pending').textContent = allTasks.filter(t => t.status === 'pendiente').length;
  document.getElementById('done').textContent = allTasks.filter(t => t.status === 'terminado').length;

  const projectSelect = document.getElementById('projectSelect');

  if (data.projects.length === 0) {
    currentProjectId = null;
  }

  projectSelect.innerHTML = '';

  data.projects.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    projectSelect.appendChild(opt);
  });

  if (!currentProjectId && data.projects.length) {
    currentProjectId = data.projects[0].id;
  }

  if (currentProjectId) {
    projectSelect.value = currentProjectId;
  }

  ['pendiente', 'progreso', 'terminado'].forEach(s => {
    document.getElementById(s).innerHTML = '';
  });

  const project = data.projects.find(p => p.id === currentProjectId);

  if (project) {
    project.tasks.forEach(t => {
      const div = document.createElement('div');
      div.className = 'task';
      div.draggable = true;

      div.ondragstart = (e) => e.dataTransfer.setData('id', t.id);

      const user = data.users.find(u => u.id == t.assigned);
      const userName = user ? user.name : '';

      div.innerHTML = `
        ${t.name}<br>
        ${t.priority}<br>
        ${userName}
        <button onclick="editTask(${t.id})">✏️</button>
        <button onclick="deleteTask(${t.id})">X</button>
      `;

      document.getElementById(t.status).appendChild(div);
    });
  }

  const usersList = document.getElementById('users');
  const assign = document.getElementById('assigned');

  usersList.innerHTML = '';
  assign.innerHTML = '';

  data.users.forEach(u => {
    const li = document.createElement('li');

    li.innerHTML = `
      ${u.name}
      <button onclick="deleteUser(${u.id})" style="margin-left:10px; background: var(--danger);">X</button>
    `;

    usersList.appendChild(li);

    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = u.name;
    assign.appendChild(opt);
  });
}

// ================= EXTRAS =================
function toggleTheme() {
  document.body.classList.toggle('dark');
}

function exportData() {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'data.json';
  a.click();
}

function importData(e) {
  const file = e.target.files[0];
  const reader = new FileReader();

  reader.onload = () => {
    data = JSON.parse(reader.result);
    save();
  };

  reader.readAsText(file);
}

function clearData() {
  if (confirm('Borrar todo?')) {
    localStorage.removeItem('kanban');
    location.reload();
  }
}

// INIT
render();
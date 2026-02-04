// DOM Elements
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const prioritySelect = document.getElementById('prioritySelect');
const categorySelect = document.getElementById('categorySelect');
const dueDateInput = document.getElementById('dueDateInput');
const tasksList = document.getElementById('tasksList');
const emptyState = document.getElementById('emptyState');
const noResults = document.getElementById('noResults');
const totalTasksEl = document.getElementById('totalTasks');
const completedTasksEl = document.getElementById('completedTasks');
const pendingTasksEl = document.getElementById('pendingTasks');
const progressFill = document.getElementById('progressFill');
const progressPercentage = document.getElementById('progressPercentage');
const completedTodayEl = document.getElementById('completedToday');
const totalTodayEl = document.getElementById('totalToday');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const sortSelect = document.getElementById('sortSelect');
const filterTabs = document.querySelectorAll('.filter-tab');
const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const editTaskInput = document.getElementById('editTaskInput');
const editPrioritySelect = document.getElementById('editPrioritySelect');
const editCategorySelect = document.getElementById('editCategorySelect');
const editDueDateInput = document.getElementById('editDueDateInput');
const modalClose = document.getElementById('modalClose');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const toast = document.getElementById('toast');

// State
let tasks = [];
let currentFilter = 'all';
let currentSort = 'newest';
let editingTaskId = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    renderTasks();
    updateStats();
    setupEventListeners();
    setMinDate();
});

// Set minimum date for due date input
function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    dueDateInput.min = today;
    editDueDateInput.min = today;
}

// Setup event listeners
function setupEventListeners() {
    // Task form submission
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addTask();
    });

    // Edit form submission
    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveEditedTask();
    });

    // Clear completed tasks
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);

    // Sort change
    sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderTasks();
    });

    // Filter tabs
    filterTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            renderTasks();
        });
    });

    // Modal controls
    modalClose.addEventListener('click', closeModal);
    cancelEditBtn.addEventListener('click', closeModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeModal();
        }
    });

    // Export/Import
    exportBtn.addEventListener('click', exportTasks);
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', importTasks);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && editModal.classList.contains('show')) {
            closeModal();
        }
    });
}

// Task CRUD Operations
function addTask() {
    const text = taskInput.value.trim();
    if (!text) return;

    const task = {
        id: Date.now().toString(),
        text: text,
        priority: prioritySelect.value,
        category: categorySelect.value,
        dueDate: dueDateInput.value,
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null
    };

    tasks.unshift(task);
    saveTasks();
    renderTasks();
    updateStats();

    // Reset form
    taskForm.reset();
    taskInput.focus();

    showToast('Task added successfully!', 'success');
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingTaskId = id;
    editTaskInput.value = task.text;
    editPrioritySelect.value = task.priority;
    editCategorySelect.value = task.category;
    editDueDateInput.value = task.dueDate;

    editModal.classList.add('show');
    editTaskInput.focus();
}

function saveEditedTask() {
    const task = tasks.find(t => t.id === editingTaskId);
    if (!task) return;

    task.text = editTaskInput.value.trim();
    task.priority = editPrioritySelect.value;
    task.category = editCategorySelect.value;
    task.dueDate = editDueDateInput.value;

    saveTasks();
    renderTasks();
    updateStats();
    closeModal();

    showToast('Task updated successfully!', 'success');
}

function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    updateStats();

    showToast('Task deleted successfully!', 'success');
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;

    saveTasks();
    renderTasks();
    updateStats();

    if (task.completed) {
        showToast('Task completed! Great job!', 'success');
    }
}

function clearCompletedTasks() {
    const completedCount = tasks.filter(t => t.completed).length;
    if (completedCount === 0) {
        showToast('No completed tasks to clear', 'warning');
        return;
    }

    if (!confirm(`Are you sure you want to delete ${completedCount} completed task(s)?`)) return;

    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
    updateStats();

    showToast(`Cleared ${completedCount} completed task(s)`, 'success');
}

// Rendering
function renderTasks() {
    const filteredTasks = getFilteredTasks();
    const sortedTasks = getSortedTasks(filteredTasks);

    if (sortedTasks.length === 0) {
        tasksList.innerHTML = '';
        emptyState.style.display = currentFilter === 'all' ? 'block' : 'none';
        noResults.style.display = currentFilter !== 'all' ? 'block' : 'none';
        return;
    }

    emptyState.style.display = 'none';
    noResults.style.display = 'none';

    tasksList.innerHTML = sortedTasks.map(task => createTaskHTML(task)).join('');

    // Add event listeners to task elements
    tasksList.querySelectorAll('.task-checkbox').forEach(checkbox => {
        checkbox.addEventListener('click', () => toggleTask(checkbox.dataset.id));
    });

    tasksList.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => editTask(btn.dataset.id));
    });

    tasksList.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => deleteTask(btn.dataset.id));
    });
}

function createTaskHTML(task) {
    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed;
    const dueDateText = task.dueDate ? formatDate(task.dueDate) : '';

    return `
        <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="task-checkbox ${task.completed ? 'checked' : ''}" data-id="${task.id}"></div>
            <div class="task-content">
                <div class="task-text">${escapeHTML(task.text)}</div>
                <div class="task-meta">
                    <span class="task-priority ${task.priority}">
                        <i class="fas fa-flag"></i>
                        ${capitalizeFirst(task.priority)}
                    </span>
                    <span class="task-category">
                        <i class="fas fa-tag"></i>
                        ${capitalizeFirst(task.category)}
                    </span>
                    ${dueDateText ? `
                        <span class="task-due-date ${isOverdue ? 'overdue' : ''}">
                            <i class="fas fa-calendar"></i>
                            ${dueDateText}
                        </span>
                    ` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="task-btn edit-btn" data-id="${task.id}" title="Edit task">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="task-btn delete-btn" data-id="${task.id}" title="Delete task">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

// Filtering and Sorting
function getFilteredTasks() {
    switch (currentFilter) {
        case 'completed':
            return tasks.filter(t => t.completed);
        case 'pending':
            return tasks.filter(t => !t.completed);
        default:
            return tasks;
    }
}

function getSortedTasks(tasksToSort) {
    const sorted = [...tasksToSort];
    
    switch (currentSort) {
        case 'oldest':
            return sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        case 'priority':
            return sorted.sort((a, b) => {
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            });
        case 'dueDate':
            return sorted.sort((a, b) => {
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate) - new Date(b.dueDate);
            });
        case 'name':
            return sorted.sort((a, b) => a.text.localeCompare(b.text));
        case 'newest':
        default:
            return sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
}

// Statistics
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    
    // Update header stats
    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;

    // Update progress
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    progressFill.style.width = `${percentage}%`;
    progressPercentage.textContent = `${percentage}%`;

    // Update today's stats
    const today = new Date().toDateString();
    const todayTasks = tasks.filter(t => 
        new Date(t.createdAt).toDateString() === today
    );
    const todayCompleted = todayTasks.filter(t => t.completed).length;
    
    completedTodayEl.textContent = `${todayCompleted} completed today`;
    totalTodayEl.textContent = `${todayTasks.length} tasks total`;
}

// Local Storage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function loadTasks() {
    const stored = localStorage.getItem('tasks');
    if (stored) {
        tasks = JSON.parse(stored);
    }
}

// Export/Import
function exportTasks() {
    const dataStr = JSON.stringify(tasks, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);

    showToast('Tasks exported successfully!', 'success');
}

function importTasks(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const importedTasks = JSON.parse(event.target.result);
            if (Array.isArray(importedTasks)) {
                tasks = importedTasks;
                saveTasks();
                renderTasks();
                updateStats();
                showToast('Tasks imported successfully!', 'success');
            } else {
                showToast('Invalid file format', 'error');
            }
        } catch (error) {
            showToast('Error importing tasks', 'error');
        }
    };
    reader.readAsText(file);

    // Reset file input
    e.target.value = '';
}

// Modal
function closeModal() {
    editModal.classList.remove('show');
    editingTaskId = null;
    editForm.reset();
}

// Toast notifications
function showToast(message, type = 'success') {
    const toastEl = toast.cloneNode(true);
    toastEl.classList.add('show', type);
    
    const icon = toastEl.querySelector('.toast-icon');
    const messageEl = toastEl.querySelector('.toast-message');
    
    switch (type) {
        case 'success':
            icon.className = 'toast-icon fas fa-check-circle';
            break;
        case 'error':
            icon.className = 'toast-icon fas fa-exclamation-circle';
            break;
        case 'warning':
            icon.className = 'toast-icon fas fa-exclamation-triangle';
            break;
    }
    
    messageEl.textContent = message;
    
    document.body.appendChild(toastEl);
    
    setTimeout(() => {
        toastEl.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(toastEl);
        }, 300);
    }, 3000);
}

// Utility functions
function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
        return 'Tomorrow';
    } else {
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
        });
    }
}

// Auto-save on page unload
window.addEventListener('beforeunload', () => {
    saveTasks();
});

// Periodic save (every 30 seconds)
setInterval(() => {
    saveTasks();
}, 30000);

// Check for overdue tasks and notify
function checkOverdueTasks() {
    const overdueTasks = tasks.filter(t => 
        t.dueDate && 
        new Date(t.dueDate) < new Date() && 
        !t.completed
    );
    
    if (overdueTasks.length > 0) {
        showToast(`You have ${overdueTasks.length} overdue task(s)`, 'warning');
    }
}

// Check overdue tasks on load and every hour
checkOverdueTasks();
setInterval(checkOverdueTasks, 3600000);

// Console welcome message
console.log('%c📝 Welcome to TaskFlow!', 'font-size: 20px; font-weight: bold; color: #4f46e5;');
console.log('%cYour productivity companion', 'font-size: 14px; color: #6b7280;');
console.log('%cFeatures: CRUD operations, Local Storage, Filtering, Sorting', 'font-size: 12px; color: #9ca3af;');

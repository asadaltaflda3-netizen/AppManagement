// Global State Management
class ProjectManager {
    constructor() {
        this.currentUser = null;
        this.tasks = [];
        this.currentTaskId = null;
        this.timers = {};
        this.collaborationIntervals = {};
        this.searchDebounceTimer = null;
        this.draggedTask = null;
        this.editLocks = new Map();
        this.liveUsers = new Map();
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.setupTheme();
        this.startCollaborationSimulation();
        this.renderTasks();
        this.updateAnalytics();
    }

    // Storage Management
    loadFromStorage() {
        const savedTasks = localStorage.getItem('tasks');
        const savedUser = localStorage.getItem('currentUser');
        
        if (savedTasks) {
            this.tasks = JSON.parse(savedTasks);
        } else {
            this.initializeSampleTasks();
        }
        
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.showApp();
        } else {
            this.showAuthScreen();
        }
    }

    saveToStorage() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
        if (this.currentUser) {
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        }
    }

    initializeSampleTasks() {
        this.tasks = [
            {
                id: this.generateId(),
                title: 'Design new landing page',
                description: 'Create mockups and wireframes for the new landing page design',
                priority: 'high',
                status: 'todo',
                assignee: 'john',
                dueDate: this.getDateString(3),
                subtasks: [
                    { id: this.generateId(), text: 'Research competitor designs', completed: true },
                    { id: this.generateId(), text: 'Create wireframes', completed: false },
                    { id: this.generateId(), text: 'Design high-fidelity mockups', completed: false }
                ],
                timeSpent: 3600,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.generateId(),
                title: 'Implement authentication system',
                description: 'Add user login and registration functionality',
                priority: 'medium',
                status: 'in-progress',
                assignee: 'sarah',
                dueDate: this.getDateString(5),
                subtasks: [
                    { id: this.generateId(), text: 'Setup database schema', completed: true },
                    { id: this.generateId(), text: 'Implement JWT tokens', completed: true },
                    { id: this.generateId(), text: 'Add password reset', completed: false }
                ],
                timeSpent: 7200,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.generateId(),
                title: 'Write API documentation',
                description: 'Document all REST API endpoints',
                priority: 'low',
                status: 'review',
                assignee: 'mike',
                dueDate: this.getDateString(7),
                subtasks: [
                    { id: this.generateId(), text: 'Document authentication endpoints', completed: true },
                    { id: this.generateId(), text: 'Document user endpoints', completed: false }
                ],
                timeSpent: 1800,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];
    }

    // Authentication
    setupEventListeners() {
        // Authentication
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Demo users
        document.querySelectorAll('.demo-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const username = btn.dataset.username;
                const role = btn.dataset.role;
                document.getElementById('username').value = username;
                document.getElementById('role').value = role;
                this.handleLogin();
            });
        });

        // Logout
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.handleLogout();
        });

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Analytics
        document.getElementById('analyticsBtn').addEventListener('click', () => {
            this.showAnalytics();
        });

        document.getElementById('closeAnalytics').addEventListener('click', () => {
            this.hideAnalytics();
        });

        // Search and filters
        document.getElementById('searchInput').addEventListener('input', () => {
            this.debounceSearch();
        });

        document.getElementById('priorityFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('assigneeFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('statusFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        // Quick add task
        document.getElementById('quickAddTask').addEventListener('click', () => {
            this.createTask('todo');
        });

        // Board/List view toggle
        document.getElementById('boardViewBtn').addEventListener('click', () => {
            this.setBoardView('board');
        });

        document.getElementById('listViewBtn').addEventListener('click', () => {
            this.setBoardView('list');
        });

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleNavigation(link);
            });
        });

        // Task modal
        document.getElementById('closeModal').addEventListener('click', () => {
            this.hideTaskModal();
        });

        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });

        document.getElementById('deleteTaskBtn').addEventListener('click', () => {
            this.deleteTask();
        });

        document.getElementById('addSubtaskBtn').addEventListener('click', () => {
            this.addSubtask();
        });

        // Time tracking
        document.getElementById('startTimer').addEventListener('click', () => {
            this.startTimer();
        });

        document.getElementById('pauseTimer').addEventListener('click', () => {
            this.pauseTimer();
        });

        // Add task buttons
        document.querySelectorAll('.add-task-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const status = btn.dataset.status;
                this.createTask(status);
            });
        });

        // Modal backdrop click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });

        // Update assignee filter
        this.updateAssigneeFilter();
    }

    handleLogin() {
        const username = document.getElementById('username').value.trim();
        const role = document.getElementById('role').value;

        if (!username || !role) {
            this.showNotification('Please enter username and select role', 'error');
            return;
        }

        this.currentUser = {
            username,
            role,
            id: this.generateId()
        };

        this.saveToStorage();
        this.showApp();
        this.showNotification(`Welcome ${username}!`, 'success');
    }

    handleLogout() {
        // Stop all timers
        Object.keys(this.timers).forEach(taskId => {
            this.pauseTimer(taskId);
        });

        this.currentUser = null;
        localStorage.removeItem('currentUser');
        this.showAuthScreen();
        this.showNotification('Logged out successfully', 'success');
    }

    showAuthScreen() {
        document.getElementById('authScreen').classList.remove('hidden');
        document.getElementById('app').classList.add('hidden');
    }

    showApp() {
        document.getElementById('authScreen').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        
        // Update user info
        document.getElementById('currentUserName').textContent = this.currentUser.username;
        document.getElementById('currentUserRole').textContent = this.currentUser.role;
        
        // Update user avatar
        const initials = this.currentUser.username.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
        document.getElementById('userAvatarText').textContent = initials;
        document.getElementById('dropdownUserAvatar').textContent = initials;
        
        // Update dropdown user info
        document.getElementById('dropdownUserName').textContent = this.currentUser.username;
        document.getElementById('dropdownUserRole').textContent = this.currentUser.role.charAt(0).toUpperCase() + this.currentUser.role.slice(1);
        
        // Apply role-based permissions
        this.applyRolePermissions();
        
        // Update stats
        this.updateStats();
        
        // Setup keyboard shortcuts
        this.setupKeyboardShortcuts();
        
        // Setup navbar interactions
        this.setupNavbarInteractions();
    }

    applyRolePermissions() {
        const isOwner = this.currentUser.role === 'owner';
        const isEditor = this.currentUser.role === 'editor';
        const isViewer = this.currentUser.role === 'viewer';

        // Hide add task buttons for viewers
        document.querySelectorAll('.add-task-btn').forEach(btn => {
            btn.style.display = isViewer ? 'none' : 'flex';
        });

        // Hide delete button for non-owners
        const deleteBtn = document.getElementById('deleteTaskBtn');
        if (deleteBtn) {
            deleteBtn.style.display = isOwner ? 'block' : 'none';
        }
    }

    // Stats Management
    updateStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.status === 'done').length;
        const inProgressTasks = this.tasks.filter(t => t.status === 'in-progress').length;
        const overdueTasks = this.tasks.filter(t => {
            const dueDate = new Date(t.dueDate);
            const today = new Date();
            return dueDate < today && t.status !== 'done';
        }).length;

        // Update main stats
        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('inProgressTasks').textContent = inProgressTasks;
        document.getElementById('overdueTasks').textContent = overdueTasks;
        
        // Update quick stats in navbar
        document.getElementById('quickTotal').textContent = totalTasks;
        document.getElementById('quickCompleted').textContent = completedTasks;
        document.getElementById('quickProgress').textContent = inProgressTasks;
    }

    // Navigation
    handleNavigation(link) {
        // Remove active class from all nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Add active class to clicked nav item
        link.parentElement.classList.add('active');
        
        const navText = link.querySelector('.nav-text').textContent;
        
        switch(navText) {
            case 'Board':
                // Already on board, do nothing
                break;
            case 'Analytics':
                this.showAnalytics();
                break;
            case 'Team':
                this.showTeamView();
                break;
        }
    }

    // View Management
    setBoardView(view) {
        const board = document.getElementById('kanbanBoard');
        const boardBtn = document.getElementById('boardViewBtn');
        const listBtn = document.getElementById('listViewBtn');
        
        if (view === 'list') {
            board.classList.add('list-view');
            boardBtn.classList.remove('active');
            listBtn.classList.add('active');
        } else {
            board.classList.remove('list-view');
            boardBtn.classList.add('active');
            listBtn.classList.remove('active');
        }
    }

    showTeamView() {
        // Show team members and their tasks
        this.showNotification('Team view coming soon!', 'info');
    }

    // Keyboard Shortcuts
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+K or Cmd+K for global search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                document.getElementById('globalSearchInput').focus();
            }
            
            // Ctrl+N for new task
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.createTask('todo');
            }
            
            // Escape to close modals and dropdowns
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.active').forEach(modal => {
                    modal.classList.remove('active');
                });
                document.querySelectorAll('.notification-dropdown.active, .user-dropdown.active').forEach(dropdown => {
                    dropdown.classList.remove('active');
                });
            }
        });
    }
    
    // Navbar Interactions
    setupNavbarInteractions() {
        // Global search
        const globalSearchInput = document.getElementById('globalSearchInput');
        if (globalSearchInput) {
            globalSearchInput.addEventListener('input', () => {
                this.debounceSearch();
            });
        }
        
        // Notification dropdown
        const notificationBtn = document.getElementById('notificationBtn');
        const notificationDropdown = document.getElementById('notificationDropdown');
        
        if (notificationBtn && notificationDropdown) {
            notificationBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                notificationDropdown.classList.toggle('active');
                // Close user dropdown if open
                document.getElementById('userDropdown')?.classList.remove('active');
            });
        }
        
        // User dropdown
        const userMenuBtn = document.getElementById('userMenuBtn');
        const userDropdown = document.getElementById('userDropdown');
        
        if (userMenuBtn && userDropdown) {
            userMenuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                userDropdown.classList.toggle('active');
                // Close notification dropdown if open
                document.getElementById('notificationDropdown')?.classList.remove('active');
            });
        }
        
        // Close dropdowns when clicking outside
        document.addEventListener('click', () => {
            notificationDropdown?.classList.remove('active');
            userDropdown?.classList.remove('active');
        });
        
        // Mark all as read
        const markAllReadBtn = document.querySelector('.mark-all-read');
        if (markAllReadBtn) {
            markAllReadBtn.addEventListener('click', () => {
                document.querySelectorAll('.notification-item.unread').forEach(item => {
                    item.classList.remove('unread');
                });
                const badge = document.querySelector('.notification-badge');
                if (badge) badge.style.display = 'none';
            });
        }
        
        // Notification item clicks
        document.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', () => {
                item.classList.remove('unread');
            });
        });
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const themes = ['light', 'dark', 'high-contrast'];
        const currentIndex = themes.indexOf(currentTheme);
        const nextTheme = themes[(currentIndex + 1) % themes.length];
        
        document.documentElement.setAttribute('data-theme', nextTheme);
        localStorage.setItem('theme', nextTheme);
        this.updateThemeIcon(nextTheme);
    }

    updateThemeIcon(theme) {
        const icon = document.querySelector('.theme-icon');
        const icons = {
            'light': '🌙',
            'dark': '☀️',
            'high-contrast': '🎯'
        };
        icon.textContent = icons[theme];
    }

    // Task Management
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    getDateString(daysFromNow = 0) {
        const date = new Date();
        date.setDate(date.getDate() + daysFromNow);
        return date.toISOString().split('T')[0];
    }

    createTask(status = 'todo') {
        if (this.currentUser.role === 'viewer') {
            this.showNotification('Viewers cannot create tasks', 'error');
            return;
        }

        const newTask = {
            id: this.generateId(),
            title: 'New Task',
            description: '',
            priority: 'medium',
            status,
            assignee: '',
            dueDate: this.getDateString(7),
            subtasks: [],
            timeSpent: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.tasks.push(newTask);
        this.saveToStorage();
        this.renderTasks();
        this.openTaskModal(newTask.id);
        this.showNotification('Task created successfully', 'success');
    }

    openTaskModal(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        this.currentTaskId = taskId;

        // Check edit lock
        if (this.editLocks.has(taskId) && this.editLocks.get(taskId) !== this.currentUser.username) {
            this.showNotification('Task is being edited by ' + this.editLocks.get(taskId), 'warning');
            return;
        }

        // Acquire edit lock
        this.editLocks.set(taskId, this.currentUser.username);
        this.simulateEditLockRelease(taskId);

        // Populate modal
        document.getElementById('modalTitle').textContent = 'Edit Task';
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskDueDate').value = task.dueDate;
        document.getElementById('taskAssignee').value = task.assignee || '';

        // Render subtasks
        this.renderSubtasks(task.subtasks);

        // Update time display
        this.updateTimeDisplay(task.timeSpent);

        // Update completion
        this.updateCompletion(task);

        // Show modal
        document.getElementById('taskModal').classList.add('active');

        // Apply role permissions
        this.applyModalPermissions();
    }

    applyModalPermissions() {
        const isOwner = this.currentUser.role === 'owner';
        const isEditor = this.currentUser.role === 'editor';
        const isViewer = this.currentUser.role === 'viewer';

        // Disable form fields for viewers
        const formElements = document.querySelectorAll('#taskForm input, #taskForm select, #taskForm textarea');
        formElements.forEach(element => {
            element.disabled = isViewer;
        });

        // Hide action buttons for viewers
        const actionButtons = document.querySelectorAll('#taskForm button');
        actionButtons.forEach(btn => {
            if (btn.id !== 'closeModal') {
                btn.style.display = isViewer ? 'none' : 'inline-block';
            }
        });
    }

    renderSubtasks(subtasks) {
        const container = document.getElementById('subtasksContainer');
        container.innerHTML = '';

        subtasks.forEach(subtask => {
            const subtaskEl = document.createElement('div');
            subtaskEl.className = 'subtask-item';
            subtaskEl.innerHTML = `
                <input type="checkbox" class="subtask-checkbox" ${subtask.completed ? 'checked' : ''} 
                       data-id="${subtask.id}" ${this.currentUser.role === 'viewer' ? 'disabled' : ''}>
                <span class="subtask-text ${subtask.completed ? 'completed' : ''}">${subtask.text}</span>
                <button class="subtask-remove" data-id="${subtask.id}" 
                        ${this.currentUser.role === 'viewer' ? 'style="display:none"' : ''}>×</button>
            `;

            // Add event listeners
            const checkbox = subtaskEl.querySelector('.subtask-checkbox');
            checkbox.addEventListener('change', () => {
                this.toggleSubtask(subtask.id);
            });

            const removeBtn = subtaskEl.querySelector('.subtask-remove');
            removeBtn.addEventListener('click', () => {
                this.removeSubtask(subtask.id);
            });

            container.appendChild(subtaskEl);
        });
    }

    addSubtask() {
        const text = prompt('Enter subtask description:');
        if (!text) return;

        const task = this.tasks.find(t => t.id === this.currentTaskId);
        if (!task) return;

        const newSubtask = {
            id: this.generateId(),
            text,
            completed: false
        };

        task.subtasks.push(newSubtask);
        task.updatedAt = new Date().toISOString();
        
        this.renderSubtasks(task.subtasks);
        this.updateCompletion(task);
        this.saveToStorage();
    }

    toggleSubtask(subtaskId) {
        const task = this.tasks.find(t => t.id === this.currentTaskId);
        if (!task) return;

        const subtask = task.subtasks.find(s => s.id === subtaskId);
        if (subtask) {
            subtask.completed = !subtask.completed;
            task.updatedAt = new Date().toISOString();
            this.updateCompletion(task);
            this.saveToStorage();
            this.renderTasks();
        }
    }

    removeSubtask(subtaskId) {
        const task = this.tasks.find(t => t.id === this.currentTaskId);
        if (!task) return;

        task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
        task.updatedAt = new Date().toISOString();
        
        this.renderSubtasks(task.subtasks);
        this.updateCompletion(task);
        this.saveToStorage();
    }

    updateCompletion(task) {
        const totalSubtasks = task.subtasks.length;
        const completedSubtasks = task.subtasks.filter(s => s.completed).length;
        const percentage = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

        document.getElementById('completionPercentage').textContent = `${percentage}%`;
        document.getElementById('progressFill').style.width = `${percentage}%`;
    }

    saveTask() {
        const task = this.tasks.find(t => t.id === this.currentTaskId);
        if (!task) return;

        task.title = document.getElementById('taskTitle').value;
        task.description = document.getElementById('taskDescription').value;
        task.priority = document.getElementById('taskPriority').value;
        task.dueDate = document.getElementById('taskDueDate').value;
        task.assignee = document.getElementById('taskAssignee').value;
        task.updatedAt = new Date().toISOString();

        this.saveToStorage();
        this.renderTasks();
        this.hideTaskModal();
        this.showNotification('Task saved successfully', 'success');
        this.updateStats(); // Update stats after saving
    }

    deleteTask() {
        if (this.currentUser.role !== 'owner') {
            this.showNotification('Only owners can delete tasks', 'error');
            return;
        }

        if (!confirm('Are you sure you want to delete this task?')) return;

        this.tasks = this.tasks.filter(t => t.id !== this.currentTaskId);
        this.saveToStorage();
        this.renderTasks();
        this.hideTaskModal();
        this.showNotification('Task deleted successfully', 'success');
        this.updateStats(); // Update stats after deleting
    }

    hideTaskModal() {
        document.getElementById('taskModal').classList.remove('active');
        
        // Release edit lock
        if (this.currentTaskId) {
            this.editLocks.delete(this.currentTaskId);
        }
        
        this.currentTaskId = null;
    }

    // Time Tracking
    startTimer() {
        if (!this.currentTaskId) return;

        if (this.timers[this.currentTaskId]) {
            this.showNotification('Timer is already running', 'warning');
            return;
        }

        const task = this.tasks.find(t => t.id === this.currentTaskId);
        if (!task) return;

        this.timers[this.currentTaskId] = {
            startTime: Date.now(),
            interval: setInterval(() => {
                this.updateTimerDisplay(this.currentTaskId);
            }, 1000)
        };

        document.getElementById('startTimer').disabled = true;
        document.getElementById('pauseTimer').disabled = false;

        this.showNotification('Timer started', 'success');
    }

    pauseTimer() {
        if (!this.currentTaskId || !this.timers[this.currentTaskId]) return;

        const timer = this.timers[this.currentTaskId];
        const elapsed = Date.now() - timer.startTime;
        
        const task = this.tasks.find(t => t.id === this.currentTaskId);
        if (task) {
            task.timeSpent += elapsed;
            task.updatedAt = new Date().toISOString();
            this.saveToStorage();
        }

        clearInterval(timer.interval);
        delete this.timers[this.currentTaskId];

        document.getElementById('startTimer').disabled = false;
        document.getElementById('pauseTimer').disabled = true;

        this.showNotification('Timer paused', 'success');
    }

    updateTimerDisplay(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        let totalTime = task.timeSpent;
        if (this.timers[taskId]) {
            totalTime += Date.now() - this.timers[taskId].startTime;
        }

        this.updateTimeDisplay(totalTime);
    }

    updateTimeDisplay(milliseconds) {
        const hours = Math.floor(milliseconds / 3600000);
        const minutes = Math.floor((milliseconds % 3600000) / 60000);
        const seconds = Math.floor((milliseconds % 60000) / 1000);

        const display = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        document.getElementById('timeSpent').textContent = display;
    }

    // Drag and Drop
    setupDragAndDrop() {
        const taskCards = document.querySelectorAll('.task-card');
        const taskContainers = document.querySelectorAll('.tasks-container');

        taskCards.forEach(card => {
            card.addEventListener('dragstart', (e) => {
                if (this.currentUser.role === 'viewer') {
                    e.preventDefault();
                    this.showNotification('Viewers cannot move tasks', 'error');
                    return;
                }

                this.draggedTask = card;
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/html', card.innerHTML);
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                this.draggedTask = null;
            });
        });

        taskContainers.forEach(container => {
            container.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';

                const afterElement = this.getDragAfterElement(container, e.clientY);
                if (afterElement == null) {
                    container.appendChild(this.draggedTask);
                } else {
                    container.insertBefore(this.draggedTask, afterElement);
                }
            });

            container.addEventListener('drop', (e) => {
                e.preventDefault();
                if (!this.draggedTask) return;

                const taskId = this.draggedTask.dataset.taskId;
                const newStatus = container.dataset.status;
                
                this.updateTaskStatus(taskId, newStatus);
            });
        });
    }

    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];

        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;

            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    updateTaskStatus(taskId, newStatus) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        task.status = newStatus;
        task.updatedAt = new Date().toISOString();
        this.saveToStorage();
        this.renderTasks();
        this.showNotification('Task moved successfully', 'success');
        this.updateStats(); // Update stats after status change
    }

    // Search and Filter
    debounceSearch() {
        clearTimeout(this.searchDebounceTimer);
        this.searchDebounceTimer = setTimeout(() => {
            this.applyFilters();
        }, 300);
    }

    applyFilters() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const priorityFilter = document.getElementById('priorityFilter').value;
        const assigneeFilter = document.getElementById('assigneeFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;

        let filteredTasks = this.tasks.filter(task => {
            // Search filter
            if (searchTerm && !task.title.toLowerCase().includes(searchTerm) && 
                !task.description.toLowerCase().includes(searchTerm)) {
                return false;
            }

            // Priority filter
            if (priorityFilter && task.priority !== priorityFilter) {
                return false;
            }

            // Assignee filter
            if (assigneeFilter && task.assignee !== assigneeFilter) {
                return false;
            }

            // Status filter
            if (statusFilter) {
                const today = new Date();
                const dueDate = new Date(task.dueDate);
                
                switch(statusFilter) {
                    case 'overdue':
                        if (dueDate >= today) return false;
                        break;
                    case 'due-today':
                        if (dueDate.toDateString() !== today.toDateString()) return false;
                        break;
                    case 'due-week':
                        const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
                        if (dueDate > weekFromNow || dueDate < today) return false;
                        break;
                }
            }

            return true;
        });

        this.renderFilteredTasks(filteredTasks);
    }

    renderFilteredTasks(filteredTasks) {
        const containers = {
            'todo': document.getElementById('todoTasks'),
            'in-progress': document.getElementById('inProgressTasks'),
            'review': document.getElementById('reviewTasks'),
            'done': document.getElementById('doneTasks')
        };

        // Clear all containers
        Object.values(containers).forEach(container => {
            container.innerHTML = '';
        });

        // Render filtered tasks
        filteredTasks.forEach(task => {
            const taskEl = this.createTaskElement(task);
            containers[task.status].appendChild(taskEl);
        });

        // Update counts
        this.updateTaskCounts();

        // Setup drag and drop
        this.setupDragAndDrop();
    }

    // Rendering
    renderTasks() {
        this.applyFilters();
        this.updateStats(); // Update stats whenever tasks are rendered
    }

    createTaskElement(task) {
        const taskEl = document.createElement('div');
        taskEl.className = 'task-card';
        taskEl.draggable = true;
        taskEl.dataset.taskId = task.id;

        const completion = task.subtasks.length > 0 
            ? Math.round((task.subtasks.filter(s => s.completed).length / task.subtasks.length) * 100)
            : 0;

        const isOverdue = new Date(task.dueDate) < new Date() && task.status !== 'done';

        taskEl.innerHTML = `
            <div class="task-header">
                <h4 class="task-title">${task.title}</h4>
                <span class="task-priority ${task.priority}">${task.priority}</span>
            </div>
            ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
            <div class="task-meta">
                <div class="task-assignee">
                    ${task.assignee ? `👤 ${task.assignee}` : '👤 Unassigned'}
                </div>
                <div class="task-due-date ${isOverdue ? 'overdue' : ''}">
                    📅 ${new Date(task.dueDate).toLocaleDateString()}
                </div>
            </div>
            ${task.subtasks.length > 0 ? `
                <div class="task-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${completion}%"></div>
                    </div>
                </div>
            ` : ''}
        `;

        // Add click event
        taskEl.addEventListener('click', () => {
            this.openTaskModal(task.id);
        });

        return taskEl;
    }

    updateTaskCounts() {
        const counts = {
            'todo': 0,
            'in-progress': 0,
            'review': 0,
            'done': 0
        };

        document.querySelectorAll('.task-card').forEach(card => {
            const status = card.parentElement.dataset.status;
            if (counts.hasOwnProperty(status)) {
                counts[status]++;
            }
        });

        Object.keys(counts).forEach(status => {
            const countEl = document.querySelector(`.column[data-status="${status}"] .task-count`);
            if (countEl) {
                countEl.textContent = counts[status];
            }
        });
    }

    updateAssigneeFilter() {
        const assignees = [...new Set(this.tasks.map(t => t.assignee).filter(Boolean))];
        const select = document.getElementById('assigneeFilter');
        
        select.innerHTML = '<option value="">All Assignees</option>';
        assignees.forEach(assignee => {
            select.innerHTML += `<option value="${assignee}">${assignee}</option>`;
        });
    }

    // Analytics - Enhanced Professional
    showAnalytics() {
        document.getElementById('analyticsModal').classList.add('active');
        this.updateAnalyticsData();
        this.drawAnalyticsCharts();
        this.populateStatsTable();
        this.setupAnalyticsInteractions();
    }

    hideAnalytics() {
        document.getElementById('analyticsModal').classList.remove('active');
    }

    updateAnalyticsData() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.status === 'done').length;
        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        const avgTimePerTask = this.calculateAverageTimePerTask();
        const teamProductivity = this.calculateTeamProductivity();

        // Update metrics cards
        document.getElementById('totalTasksMetric').textContent = totalTasks;
        document.getElementById('completionRate').textContent = completionRate + '%';
        document.getElementById('avgTimePerTask').textContent = avgTimePerTask + 'h';
        document.getElementById('teamProductivity').textContent = teamProductivity;
    }

    calculateAverageTimePerTask() {
        const completedTasksWithTime = this.tasks.filter(t => 
            t.status === 'done' && t.timeTracked && t.timeTracked > 0
        );
        
        if (completedTasksWithTime.length === 0) return 0;
        
        const totalTime = completedTasksWithTime.reduce((sum, task) => sum + task.timeTracked, 0);
        return Math.round((totalTime / completedTasksWithTime.length) * 10) / 10;
    }

    calculateTeamProductivity() {
        const activeTasks = this.tasks.filter(t => t.status !== 'done').length;
        const completedToday = this.tasks.filter(t => {
            const completedDate = new Date(t.updatedAt);
            const today = new Date();
            return completedDate.toDateString() === today.toDateString() && t.status === 'done';
        }).length;
        
        return Math.round((completedToday * 10) + (activeTasks * 2));
    }

    drawAnalyticsCharts() {
        this.drawTrendChart();
        this.drawDistributionChart();
        this.drawPriorityChart();
        this.drawTeamPerformanceChart();
    }

    drawTrendChart() {
        const canvas = document.getElementById('trendChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Generate sample data for the last 7 days
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const completedData = [5, 8, 12, 7, 15, 9, 11];
        const createdData = [8, 6, 10, 12, 8, 11, 7];
        
        const maxValue = Math.max(...completedData, ...createdData);
        const padding = 40;
        const chartWidth = width - padding * 2;
        const chartHeight = height - padding * 2;
        
        // Draw grid lines
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border-light');
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= 5; i++) {
            const y = padding + (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }
        
        // Draw axes
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-tertiary');
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, height - padding);
        ctx.lineTo(width - padding, height - padding);
        ctx.stroke();
        
        // Draw data lines
        const drawLine = (data, color) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            
            data.forEach((value, index) => {
                const x = padding + (chartWidth / (data.length - 1)) * index;
                const y = height - padding - (value / maxValue) * chartHeight;
                
                if (index === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            });
            
            ctx.stroke();
            
            // Draw points
            ctx.fillStyle = color;
            data.forEach((value, index) => {
                const x = padding + (chartWidth / (data.length - 1)) * index;
                const y = height - padding - (value / maxValue) * chartHeight;
                
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI * 2);
                ctx.fill();
            });
        };
        
        drawLine(completedData, '#10b981');
        drawLine(createdData, '#3b82f6');
        
        // Draw labels
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary');
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        
        days.forEach((day, index) => {
            const x = padding + (chartWidth / (days.length - 1)) * index;
            ctx.fillText(day, x, height - padding + 20);
        });
    }

    drawDistributionChart() {
        const canvas = document.getElementById('distributionChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        ctx.clearRect(0, 0, width, height);
        
        const statusCounts = {
            'todo': this.tasks.filter(t => t.status === 'todo').length,
            'in-progress': this.tasks.filter(t => t.status === 'in-progress').length,
            'review': this.tasks.filter(t => t.status === 'review').length,
            'done': this.tasks.filter(t => t.status === 'done').length
        };
        
        const total = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
        if (total === 0) return;
        
        const colors = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981'];
        const labels = ['To Do', 'In Progress', 'Review', 'Done'];
        
        let currentAngle = -Math.PI / 2;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 3;
        
        Object.entries(statusCounts).forEach(([status, count], index) => {
            const sliceAngle = (count / total) * Math.PI * 2;
            
            // Draw slice
            ctx.fillStyle = colors[index];
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
            ctx.closePath();
            ctx.fill();
            
            // Draw label
            const labelAngle = currentAngle + sliceAngle / 2;
            const labelX = centerX + Math.cos(labelAngle) * (radius + 20);
            const labelY = centerY + Math.sin(labelAngle) * (radius + 20);
            
            ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary');
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(labels[index], labelX, labelY);
            ctx.fillText(`${Math.round((count / total) * 100)}%`, labelX, labelY + 12);
            
            currentAngle += sliceAngle;
        });
    }

    drawPriorityChart() {
        const canvas = document.getElementById('priorityChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        ctx.clearRect(0, 0, width, height);
        
        const priorityCounts = {
            'high': this.tasks.filter(t => t.priority === 'high').length,
            'medium': this.tasks.filter(t => t.priority === 'medium').length,
            'low': this.tasks.filter(t => t.priority === 'low').length
        };
        
        const colors = ['#ef4444', '#f59e0b', '#10b981'];
        const labels = ['High', 'Medium', 'Low'];
        const values = Object.values(priorityCounts);
        const maxValue = Math.max(...values, 1);
        
        const padding = 40;
        const barWidth = (width - padding * 2) / values.length - 20;
        const chartHeight = height - padding * 2;
        
        values.forEach((value, index) => {
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + index * (barWidth + 20) + 10;
            const y = height - padding - barHeight;
            
            // Draw bar
            ctx.fillStyle = colors[index];
            ctx.fillRect(x, y, barWidth, barHeight);
            
            // Draw value
            ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-primary');
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(value, x + barWidth / 2, y - 10);
            
            // Draw label
            ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary');
            ctx.font = '12px sans-serif';
            ctx.fillText(labels[index], x + barWidth / 2, height - padding + 20);
        });
    }

    drawTeamPerformanceChart() {
        const canvas = document.getElementById('teamChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        ctx.clearRect(0, 0, width, height);
        
        // Sample team performance data
        const teamMembers = ['John', 'Sarah', 'Mike', 'Emily', 'David'];
        const performance = [85, 92, 78, 88, 95];
        
        const maxValue = 100;
        const padding = 40;
        const barWidth = (width - padding * 2) / teamMembers.length - 15;
        const chartHeight = height - padding * 2;
        
        teamMembers.forEach((member, index) => {
            const value = performance[index];
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + index * (barWidth + 15);
            const y = height - padding - barHeight;
            
            // Create gradient for bars
            const gradient = ctx.createLinearGradient(0, y, 0, height - padding);
            gradient.addColorStop(0, '#3b82f6');
            gradient.addColorStop(1, '#1d4ed8');
            
            // Draw bar
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);
            
            // Draw value
            ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-primary');
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(value + '%', x + barWidth / 2, y - 5);
            
            // Draw label
            ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary');
            ctx.font = '11px sans-serif';
            ctx.fillText(member, x + barWidth / 2, height - padding + 15);
        });
    }

    populateStatsTable() {
        const tbody = document.getElementById('statsTableBody');
        if (!tbody) return;
        
        // Sample team data
        const teamData = [
            { name: 'John Doe', assigned: 12, completed: 8, rate: 67, time: 32, efficiency: 85, status: 'active' },
            { name: 'Sarah Smith', assigned: 15, completed: 12, rate: 80, time: 28, efficiency: 92, status: 'active' },
            { name: 'Mike Johnson', assigned: 8, completed: 6, rate: 75, time: 24, efficiency: 78, status: 'active' },
            { name: 'Emily Brown', assigned: 10, completed: 9, rate: 90, time: 30, efficiency: 88, status: 'active' },
            { name: 'David Wilson', assigned: 14, completed: 11, rate: 79, time: 35, efficiency: 82, status: 'away' }
        ];
        
        tbody.innerHTML = teamData.map(member => `
            <tr>
                <td><strong>${member.name}</strong></td>
                <td>${member.assigned}</td>
                <td>${member.completed}</td>
                <td>${member.rate}%</td>
                <td>${member.time}h</td>
                <td>${member.efficiency}%</td>
                <td>
                    <span class="status-badge ${member.status}">
                        ${member.status === 'active' ? '🟢' : '🟡'} ${member.status}
                    </span>
                </td>
            </tr>
        `).join('');
    }

    setupAnalyticsInteractions() {
        // Date range buttons
        document.querySelectorAll('.date-range-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.date-range-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.updateAnalyticsData();
                this.drawAnalyticsCharts();
            });
        });
        
        // Chart control buttons
        document.querySelectorAll('.chart-control-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const chartType = btn.dataset.chart;
                const container = btn.closest('.chart-container');
                container.querySelectorAll('.chart-control-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Redraw chart with new type
                this.drawTrendChart();
            });
        });
        
        // Export button
        document.getElementById('exportAnalytics')?.addEventListener('click', () => {
            this.exportAnalyticsData();
        });
        
        // Refresh button
        document.getElementById('refreshAnalytics')?.addEventListener('click', () => {
            this.updateAnalyticsData();
            this.drawAnalyticsCharts();
            this.populateStatsTable();
            this.showNotification('Analytics data refreshed', 'success');
        });
        
        // Table search
        document.querySelector('.table-search')?.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const rows = document.querySelectorAll('#statsTableBody tr');
            
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(searchTerm) ? '' : 'none';
            });
        });
    }

    exportAnalyticsData() {
        const data = {
            metrics: {
                totalTasks: this.tasks.length,
                completedTasks: this.tasks.filter(t => t.status === 'done').length,
                completionRate: Math.round((this.tasks.filter(t => t.status === 'done').length / this.tasks.length) * 100),
                avgTimePerTask: this.calculateAverageTimePerTask(),
                teamProductivity: this.calculateTeamProductivity()
            },
            tasks: this.tasks,
            timestamp: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `analytics-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showNotification('Analytics data exported successfully', 'success');
    }

    updateAnalytics() {
        // Calculate metrics
        const today = new Date().toDateString();
        const todayTasks = this.tasks.filter(t => 
            new Date(t.updatedAt).toDateString() === today && t.status === 'done'
        );

        const totalTime = this.tasks.reduce((sum, task) => sum + task.timeSpent, 0);
        const avgTime = this.tasks.length > 0 ? totalTime / this.tasks.length : 0;

        // Update metrics display
        document.getElementById('tasksCompletedToday').textContent = todayTasks.length;
        document.getElementById('totalTimeTracked').textContent = this.formatTime(totalTime);
        document.getElementById('avgTaskTime').textContent = this.formatTime(avgTime);

        // Draw charts
        this.drawDailyChart();
        this.drawBurndownChart();
    }

    formatTime(milliseconds) {
        const hours = Math.floor(milliseconds / 3600000);
        const minutes = Math.floor((milliseconds % 3600000) / 60000);
        return `${hours}h ${minutes}m`;
    }

    drawDailyChart() {
        const canvas = document.getElementById('dailyChart');
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Get last 7 days data
        const days = [];
        const counts = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toDateString();
            
            days.push(date.toLocaleDateString('en', { weekday: 'short' }));
            counts.push(this.tasks.filter(t => 
                new Date(t.updatedAt).toDateString() === dateStr && t.status === 'done'
            ).length);
        }

        // Draw chart
        this.drawBarChart(ctx, days, counts, canvas.width, canvas.height);
    }

    drawBurndownChart() {
        const canvas = document.getElementById('burndownChart');
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Calculate burndown data
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.status === 'done').length;
        const remainingTasks = totalTasks - completedTasks;

        const days = ['Start', 'Current'];
        const ideal = [totalTasks, 0];
        const actual = [totalTasks, remainingTasks];

        // Draw burndown lines
        this.drawLineChart(ctx, days, ideal, actual, canvas.width, canvas.height);
    }

    drawBarChart(ctx, labels, data, width, height) {
        const padding = 40;
        const chartWidth = width - padding * 2;
        const chartHeight = height - padding * 2;
        const barWidth = chartWidth / labels.length * 0.6;
        const maxValue = Math.max(...data);

        // Set colors
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.fillStyle = isDark ? '#60a5fa' : '#3b82f6';
        ctx.strokeStyle = isDark ? '#475569' : '#e2e8f0';
        ctx.fillStyle = isDark ? '#cbd5e1' : '#64748b';

        // Draw bars
        data.forEach((value, index) => {
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + (index * chartWidth / labels.length) + (chartWidth / labels.length - barWidth) / 2;
            const y = height - padding - barHeight;

            ctx.fillRect(x, y, barWidth, barHeight);
        });

        // Draw labels
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        
        labels.forEach((label, index) => {
            const x = padding + (index * chartWidth / labels.length) + (chartWidth / labels.length) / 2;
            const y = height - padding + 20;
            ctx.fillText(label, x, y);
        });
    }

    drawLineChart(ctx, labels, idealData, actualData, width, height) {
        const padding = 40;
        const chartWidth = width - padding * 2;
        const chartHeight = height - padding * 2;
        const maxValue = Math.max(...idealData, ...actualData);

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        // Draw ideal line
        ctx.strokeStyle = isDark ? '#10b981' : '#059669';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        idealData.forEach((value, index) => {
            const x = padding + (index * chartWidth / (labels.length - 1));
            const y = height - padding - (value / maxValue) * chartHeight;
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();

        // Draw actual line
        ctx.strokeStyle = isDark ? '#ef4444' : '#dc2626';
        ctx.beginPath();
        
        actualData.forEach((value, index) => {
            const x = padding + (index * chartWidth / (labels.length - 1));
            const y = height - padding - (value / maxValue) * chartHeight;
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();

        // Draw labels
        ctx.fillStyle = isDark ? '#cbd5e1' : '#64748b';
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        
        labels.forEach((label, index) => {
            const x = padding + (index * chartWidth / (labels.length - 1));
            const y = height - padding + 20;
            ctx.fillText(label, x, y);
        });
    }

    // Real-time Collaboration Simulation
    startCollaborationSimulation() {
        // Simulate live users
        setInterval(() => {
            this.simulateLiveUserActivity();
        }, 5000);

        // Simulate task updates
        setInterval(() => {
            this.simulateTaskUpdates();
        }, 10000);
    }

    simulateLiveUserActivity() {
        const users = ['alex', 'emma', 'chris'];
        const activities = ['viewing task', 'editing task', 'adding comment'];
        
        const randomUser = users[Math.floor(Math.random() * users.length)];
        const randomActivity = activities[Math.floor(Math.random() * activities.length)];
        
        this.showLiveIndicator(randomUser, randomActivity);
    }

    simulateTaskUpdates() {
        if (Math.random() > 0.7 && this.tasks.length > 0) {
            const randomTask = this.tasks[Math.floor(Math.random() * this.tasks.length)];
            const users = ['alex', 'emma', 'chris'];
            const randomUser = users[Math.floor(Math.random() * users.length)];
            
            this.showLiveIndicator(randomUser, `updated "${randomTask.title}"`);
        }
    }

    showLiveIndicator(username, activity) {
        const container = document.getElementById('liveIndicators');
        
        const indicator = document.createElement('div');
        indicator.className = 'live-indicator';
        indicator.innerHTML = `
            <div class="user-avatar">${username[0].toUpperCase()}</div>
            <span><strong>${username}</strong> ${activity}</span>
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;

        container.appendChild(indicator);

        // Remove after 3 seconds
        setTimeout(() => {
            indicator.remove();
        }, 3000);
    }

    simulateEditLockRelease(taskId) {
        setTimeout(() => {
            this.editLocks.delete(taskId);
        }, 30000); // Release lock after 30 seconds
    }

    // Notifications
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'success' ? 'var(--success-color)' : 
                         type === 'error' ? 'var(--danger-color)' : 
                         type === 'warning' ? 'var(--warning-color)' : 'var(--primary-color)'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            box-shadow: var(--shadow-lg);
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new ProjectManager();
});

// Handle page visibility change for time tracking
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        // Page is hidden, pause all timers
        // This is handled by the ProjectManager instance
    }
});

// Handle beforeunload to stop timers
window.addEventListener('beforeunload', () => {
    // Stop all timers before page unload
    if (window.projectManager) {
        Object.keys(window.projectManager.timers).forEach(taskId => {
            window.projectManager.pauseTimer(taskId);
        });
    }
});

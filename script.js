document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const timeDisplay = document.getElementById('time');
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const resetBtn = document.getElementById('resetBtn');
    const workDurationInput = document.getElementById('workDuration');
    const breakDurationInput = document.getElementById('breakDuration');
    const longBreakDurationInput = document.getElementById('longBreakDuration');
    const pomodorosBeforeLongBreakInput = document.getElementById('pomodorosBeforeLongBreak');
    const taskInput = document.getElementById('taskInput');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const taskList = document.getElementById('taskList');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const clearCompletedBtn = document.getElementById('clearCompletedBtn');
    const tasksRemaining = document.getElementById('tasksRemaining');
    const completedPomodorosDisplay = document.getElementById('completedPomodoros');
    const totalPomodorosDisplay = document.getElementById('totalPomodoros');
    const notification = document.getElementById('notification');
    const alarmSound = document.getElementById('alarmSound');
    const tickSound = document.getElementById('tickSound');
    const progressCircle = document.querySelector('.progress-ring__circle');
    
    // Timer variables
    let timer;
    let timeLeft = 25 * 60; // 25 minutes in seconds
    let isRunning = false;
    let isWorkTime = true;
    let completedPomodoros = 0;
    let pomodorosBeforeLongBreak = 4;
    let totalPomodorosToday = 0;
    let circumference = 2 * Math.PI * 100;
    
    // Set the initial stroke dash array and offset
    progressCircle.style.strokeDasharray = circumference;
    progressCircle.style.strokeDashoffset = circumference;
    
    // Task variables
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'all';
    
    // Initialize the app
    init();
    
    function init() {
        updateTimeDisplay();
        renderTasks();
        updateTaskStats();
        updatePomodoroCount();
        
        // Load settings from localStorage
        const settings = JSON.parse(localStorage.getItem('pomodoroSettings')) || {};
        if (settings.workDuration) workDurationInput.value = settings.workDuration;
        if (settings.breakDuration) breakDurationInput.value = settings.breakDuration;
        if (settings.longBreakDuration) longBreakDurationInput.value = settings.longBreakDuration;
        if (settings.pomodorosBeforeLongBreak) pomodorosBeforeLongBreakInput.value = settings.pomodorosBeforeLongBreak;
        
        // Set initial timer values based on inputs
        updateTimerValues();
    }
    
    // Timer functions
    function updateTimerValues() {
        const settings = {
            workDuration: parseInt(workDurationInput.value),
            breakDuration: parseInt(breakDurationInput.value),
            longBreakDuration: parseInt(longBreakDurationInput.value),
            pomodorosBeforeLongBreak: parseInt(pomodorosBeforeLongBreakInput.value)
        };
        
        localStorage.setItem('pomodoroSettings', JSON.stringify(settings));
        
        pomodorosBeforeLongBreak = settings.pomodorosBeforeLongBreak;
        
        if (!isRunning) {
            if (isWorkTime) {
                timeLeft = settings.workDuration * 60;
            } else {
                timeLeft = (completedPomodoros % pomodorosBeforeLongBreak === 0 ? 
                          settings.longBreakDuration : settings.breakDuration) * 60;
            }
            updateTimeDisplay();
        }
    }
    
    function startTimer() {
        if (!isRunning) {
            isRunning = true;
            startBtn.disabled = true;
            pauseBtn.disabled = false;
            
            timer = setInterval(() => {
                timeLeft--;
                updateTimeDisplay();
                
                // Play tick sound every second
                if (timeLeft > 0 && timeLeft % 2 === 0) {
                    tickSound.currentTime = 0;
                    tickSound.play().catch(e => console.log("Audio play error:", e));
                }
                
                if (timeLeft <= 0) {
                    clearInterval(timer);
                    timerComplete();
                }
            }, 1000);
        }
    }
    
    function pauseTimer() {
        if (isRunning) {
            clearInterval(timer);
            isRunning = false;
            startBtn.disabled = false;
            pauseBtn.disabled = true;
        }
    }
    
    function resetTimer() {
        pauseTimer();
        isWorkTime = true;
        completedPomodoros = 0;
        updateTimerValues();
        updatePomodoroCount();
        progressCircle.style.stroke = 'var(--primary-color)';
    }
    
    function timerComplete() {
        isRunning = false;
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        
        // Play alarm sound
        alarmSound.currentTime = 0;
        alarmSound.play().catch(e => console.log("Audio play error:", e));
        
        if (isWorkTime) {
            completedPomodoros++;
            totalPomodorosToday++;
            updatePomodoroCount();
            
            // Check if we should take a long break
            const isLongBreak = completedPomodoros % pomodorosBeforeLongBreak === 0;
            
            showNotification(`Time for a ${isLongBreak ? 'long ' : ''}break!`);
            isWorkTime = false;
            timeLeft = (isLongBreak ? 
                       parseInt(longBreakDurationInput.value) : 
                       parseInt(breakDurationInput.value)) * 60;
            
            // Change progress circle color for break
            progressCircle.style.stroke = isLongBreak ? 'var(--long-break-color)' : 'var(--break-color)';
            
            // Auto-start break if enabled (you could add a setting for this)
            // startTimer();
        } else {
            showNotification('Back to work!');
            isWorkTime = true;
            timeLeft = parseInt(workDurationInput.value) * 60;
            
            // Change progress circle color for work
            progressCircle.style.stroke = 'var(--primary-color)';
        }
        
        updateTimeDisplay();
        saveTasks();
    }
    
    function updateTimeDisplay() {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Update progress circle
        const totalTime = isWorkTime ? 
            parseInt(workDurationInput.value) * 60 : 
            (completedPomodoros % pomodorosBeforeLongBreak === 0 ? 
             parseInt(longBreakDurationInput.value) : 
             parseInt(breakDurationInput.value)) * 60;
        
        const offset = circumference - (timeLeft / totalTime) * circumference;
        progressCircle.style.strokeDashoffset = offset;
    }
    
    function updatePomodoroCount() {
        completedPomodorosDisplay.textContent = completedPomodoros;
        totalPomodorosDisplay.textContent = totalPomodorosToday;
    }
    
    // Task functions
    function addTask() {
        const text = taskInput.value.trim();
        if (text) {
            const newTask = {
                id: Date.now(),
                text,
                completed: false,
                pomodoros: 0,
                estimatedPomodoros: 1
            };
            
            tasks.unshift(newTask);
            taskInput.value = '';
            renderTasks();
            updateTaskStats();
            saveTasks();
        }
    }
    
    function renderTasks() {
        taskList.innerHTML = '';
        
        let filteredTasks = tasks;
        if (currentFilter === 'active') {
            filteredTasks = tasks.filter(task => !task.completed);
        } else if (currentFilter === 'completed') {
            filteredTasks = tasks.filter(task => task.completed);
        }
        
        if (filteredTasks.length === 0) {
            const emptyState = document.createElement('li');
            emptyState.className = 'empty-state';
            emptyState.textContent = currentFilter === 'all' ? 
                'No tasks yet. Add one above!' : 
                `No ${currentFilter} tasks.`;
            taskList.appendChild(emptyState);
            return;
        }
        
        filteredTasks.forEach(task => {
            const taskItem = document.createElement('li');
            taskItem.className = 'task-item';
            taskItem.dataset.id = task.id;
            
            taskItem.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <span class="task-text ${task.completed ? 'completed' : ''}">${task.text}</span>
                <span class="task-pomodoro-count">${task.pomodoros}/${task.estimatedPomodoros}</span>
                <div class="task-actions">
                    <button class="edit-btn"><i class="fas fa-edit"></i></button>
                    <button class="delete-btn"><i class="fas fa-trash"></i></button>
                </div>
            `;
            
            taskList.appendChild(taskItem);
            
            // Add event listeners
            const checkbox = taskItem.querySelector('.task-checkbox');
            const editBtn = taskItem.querySelector('.edit-btn');
            const deleteBtn = taskItem.querySelector('.delete-btn');
            
            checkbox.addEventListener('change', () => toggleTaskComplete(task.id));
            editBtn.addEventListener('click', () => editTask(task.id));
            deleteBtn.addEventListener('click', () => deleteTask(task.id));
        });
    }
    
    function toggleTaskComplete(taskId) {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            renderTasks();
            updateTaskStats();
            saveTasks();
        }
    }
    
    function editTask(taskId) {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            const newText = prompt('Edit task:', task.text);
            if (newText !== null) {
                task.text = newText.trim();
                renderTasks();
                saveTasks();
            }
        }
    }
    
    function deleteTask(taskId) {
        tasks = tasks.filter(t => t.id !== taskId);
        renderTasks();
        updateTaskStats();
        saveTasks();
    }
    
    function clearCompletedTasks() {
        tasks = tasks.filter(t => !t.completed);
        renderTasks();
        updateTaskStats();
        saveTasks();
    }
    
    function updateTaskStats() {
        const activeTasks = tasks.filter(t => !t.completed).length;
        tasksRemaining.textContent = `${activeTasks} ${activeTasks === 1 ? 'task' : 'tasks'} left`;
    }
    
    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }
    
    // UI functions
    function showNotification(message) {
        notification.textContent = message;
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
    
    function applyFilter(filter) {
        currentFilter = filter;
        filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        renderTasks();
    }
    
    // Event listeners
    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', pauseTimer);
    resetBtn.addEventListener('click', resetTimer);
    
    workDurationInput.addEventListener('change', updateTimerValues);
    breakDurationInput.addEventListener('change', updateTimerValues);
    longBreakDurationInput.addEventListener('change', updateTimerValues);
    pomodorosBeforeLongBreakInput.addEventListener('change', updateTimerValues);
    
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
    });
    
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    
    // Add animation to timer when work time starts
    startBtn.addEventListener('click', () => {
        timeDisplay.classList.add('pulse');
    });
    
    pauseBtn.addEventListener('click', () => {
        timeDisplay.classList.remove('pulse');
    });
    
    resetBtn.addEventListener('click', () => {
        timeDisplay.classList.remove('pulse');
    });
});
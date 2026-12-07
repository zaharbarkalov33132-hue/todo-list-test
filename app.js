(() => {
  const STORAGE_KEY = "todo-list-tasks-v1";
  const THEME_KEY = "todo-list-theme-v1";

  const STARTER_TASKS = [
    { id: "starter-1", text: "Проверить список задач на телефоне и ПК", done: true },
    { id: "starter-2", text: "Добавить свою задачу через поле выше", done: false },
    { id: "starter-3", text: "Обновить страницу (F5) — список сохранится автоматически", done: false }
  ];

  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const listEl = document.getElementById("todo-list");
  const emptyEl = document.getElementById("empty-state");
  const emptyTitleEl = document.getElementById("empty-title");
  const emptySubEl = document.getElementById("empty-sub");
  const clearDoneBtn = document.getElementById("clear-done");
  const progressText = document.getElementById("progress-text");
  const progressFill = document.getElementById("progress-fill");
  const progressBarWrap = document.getElementById("progress-bar-wrap");
  const countAllEl = document.getElementById("count-all");
  const countActiveEl = document.getElementById("count-active");
  const countDoneEl = document.getElementById("count-done");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));

  let tasks = loadTasks();
  let currentFilter = "all";
  let editingId = null;

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(STARTER_TASKS));
        return STARTER_TASKS.map((t) => ({ ...t }));
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.text === "string" &&
          typeof item.done === "boolean"
      );
    } catch {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  function createId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return String(Date.now()) + "-" + String(Math.random()).slice(2, 8);
  }

  function addTask(text) {
    const clean = text.trim();
    if (!clean) return;
    tasks.unshift({
      id: createId(),
      text: clean,
      done: false
    });
    saveTasks();
    render();
  }

  function toggleTask(id) {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, done: !task.done } : task
    );
    saveTasks();
    render();
  }

  function updateTaskText(id, nextText) {
    const clean = nextText.trim();
    editingId = null;
    if (clean) {
      tasks = tasks.map((task) =>
        task.id === id ? { ...task, text: clean } : task
      );
      saveTasks();
    }
    render();
  }

  function deleteTask(id) {
    if (editingId === id) editingId = null;
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    render();
  }

  function clearCompleted() {
    tasks = tasks.filter((task) => !task.done);
    saveTasks();
    render();
  }

  function getFilteredTasks() {
    if (currentFilter === "active") return tasks.filter((t) => !t.done);
    if (currentFilter === "done") return tasks.filter((t) => t.done);
    return tasks;
  }

  function createSvgIcon(pathD) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "17");
    svg.setAttribute("height", "17");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathD);
    svg.appendChild(path);
    return svg;
  }

  function renderThemeIcon() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    themeToggleBtn.textContent = "";
    // Sun for dark mode (switch to light), Moon for light mode (switch to dark)
    const d = isDark
      ? "M12 3v2m0 14v2m9-9h-2M5 12H3m15.36-6.36-1.41 1.41M7.05 16.95l-1.41 1.41m12.72 0-1.41-1.41M7.05 7.05 5.64 5.64M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"
      : "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z";
    themeToggleBtn.appendChild(createSvgIcon(d));
    themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Включить светлую тему" : "Включить тёмную тему"
    );
  }

  themeToggleBtn.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    if (next === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    renderThemeIcon();
  });

  function render() {
    const total = tasks.length;
    const doneCount = tasks.filter((t) => t.done).length;
    const activeCount = total - doneCount;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    progressText.textContent = `${doneCount} из ${total}`;
    progressFill.style.width = `${pct}%`;
    progressBarWrap.setAttribute("aria-valuenow", String(pct));

    countAllEl.textContent = String(total);
    countActiveEl.textContent = String(activeCount);
    countDoneEl.textContent = String(doneCount);

    clearDoneBtn.hidden = doneCount === 0;

    const visible = getFilteredTasks();
    listEl.textContent = "";

    if (visible.length === 0) {
      emptyEl.hidden = false;
      if (total === 0) {
        emptyTitleEl.textContent = "Пока задач нет";
        emptySubEl.textContent = "Добавьте первую задачу выше — список сохранится автоматически.";
      } else if (currentFilter === "active") {
        emptyTitleEl.textContent = "Все задачи выполнены";
        emptySubEl.textContent = "Отличная работа — активных задач не осталось.";
      } else {
        emptyTitleEl.textContent = "Нет выполненных задач";
        emptySubEl.textContent = "Отметьте любую задачу галочкой, чтобы она появилась здесь.";
      }
      return;
    }

    emptyEl.hidden = true;

    const fragment = document.createDocumentFragment();
    for (const task of visible) {
      const li = document.createElement("li");
      li.className = "todo-item" + (task.done ? " is-done" : "");
      li.dataset.id = task.id;

      const checkId = "task-" + task.id;
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "todo-check";
      checkbox.id = checkId;
      checkbox.checked = task.done;
      checkbox.addEventListener("change", () => toggleTask(task.id));

      if (editingId === task.id) {
        const editInput = document.createElement("input");
        editInput.type = "text";
        editInput.className = "todo-edit-input";
        editInput.value = task.text;
        editInput.maxLength = 240;

        let cancelled = false;
        editInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            updateTaskText(task.id, editInput.value);
          } else if (e.key === "Escape") {
            cancelled = true;
            editingId = null;
            render();
          }
        });
        editInput.addEventListener("blur", () => {
          if (!cancelled) updateTaskText(task.id, editInput.value);
        });

        li.append(checkbox, editInput);
        fragment.appendChild(li);
        setTimeout(() => {
          editInput.focus();
          editInput.select();
        }, 0);
        continue;
      }

      const label = document.createElement("label");
      label.className = "todo-label";
      label.htmlFor = checkId;
      label.textContent = task.text;
      label.addEventListener("dblclick", (e) => {
        e.preventDefault();
        editingId = task.id;
        render();
      });

      const actions = document.createElement("div");
      actions.className = "todo-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-edit";
      editBtn.setAttribute("aria-label", `Редактировать задачу: ${task.text}`);
      editBtn.appendChild(createSvgIcon("M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"));
      editBtn.addEventListener("click", () => {
        editingId = task.id;
        render();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-delete";
      delBtn.setAttribute("aria-label", `Удалить задачу: ${task.text}`);
      delBtn.appendChild(createSvgIcon("M18 6L6 18M6 6l12 12"));
      delBtn.addEventListener("click", () => deleteTask(task.id));

      actions.append(editBtn, delBtn);
      li.append(checkbox, label, actions);
      fragment.appendChild(li);
    }

    listEl.appendChild(fragment);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    addTask(input.value);
    input.value = "";
    input.focus();
  });

  clearDoneBtn.addEventListener("click", clearCompleted);

  for (const btn of filterBtns) {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter || "all";
      for (const b of filterBtns) {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      }
      render();
    });
  }

  renderThemeIcon();
  render();
})();

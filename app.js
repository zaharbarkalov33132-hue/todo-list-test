(() => {
  const STORAGE_KEY = "todo-list-tasks-v1";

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
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));

  let tasks = loadTasks();
  let currentFilter = "all";

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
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

  function deleteTask(id) {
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

  function createDeleteIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M18 6L6 18M6 6l12 12");
    svg.appendChild(path);
    return svg;
  }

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

      const label = document.createElement("label");
      label.className = "todo-label";
      label.htmlFor = checkId;
      label.textContent = task.text;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-delete";
      delBtn.setAttribute("aria-label", `Удалить задачу: ${task.text}`);
      delBtn.appendChild(createDeleteIcon());
      delBtn.addEventListener("click", () => deleteTask(task.id));

      li.append(checkbox, label, delBtn);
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

  render();
})();

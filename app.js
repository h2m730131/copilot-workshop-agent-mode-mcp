const STORAGE_KEY = "todo-list-items";
const FILTER_STORAGE_KEY = "todo-list-filter";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const emptyMessage = document.querySelector("#empty-message");
const remainingCount = document.querySelector("#remaining-count");
const storageError = document.querySelector("#storage-error");
const themeToggle = document.querySelector("#theme-toggle");
const filterButtons = document.querySelectorAll("[data-filter]");
const colorSchemePreference = window.matchMedia("(prefers-color-scheme: dark)");
const THEME_STORAGE_KEY = "todo-list-theme";

let todos = loadTodos();
let activeFilter = loadFilterPreference();
let savedTheme = loadThemePreference();
let activeTheme = savedTheme ?? (colorSchemePreference.matches ? "dark" : "light");

function loadFilterPreference() {
  try {
    const preference = localStorage.getItem(FILTER_STORAGE_KEY);
    return preference === "all" || preference === "active" || preference === "completed"
      ? preference
      : "all";
  } catch (error) {
    console.error("無法讀取篩選設定：", error);
    return "all";
  }
}

function loadThemePreference() {
  try {
    const preference = localStorage.getItem(THEME_STORAGE_KEY);
    return preference === "light" || preference === "dark" ? preference : null;
  } catch (error) {
    console.error("無法讀取主題設定：", error);
    return null;
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "dark" ? "☀️ 淺色模式" : "🌙 深色模式";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "切換為淺色模式" : "切換為深色模式",
  );
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
}

function loadTodos() {
  const savedTodos = localStorage.getItem(STORAGE_KEY);

  if (savedTodos === null) {
    return [];
  }

  try {
    const parsedTodos = JSON.parse(savedTodos);
    const isValid = Array.isArray(parsedTodos)
      && parsedTodos.every((todo) =>
        todo
        && typeof todo.id === "string"
        && typeof todo.text === "string"
        && typeof todo.completed === "boolean"
      );

    if (!isValid) {
      throw new TypeError("待辦清單資料格式無效。");
    }

    return parsedTodos;
  } catch (error) {
    console.error("無法讀取已儲存的待辦清單：", error);
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    storageError.hidden = true;
    return true;
  } catch (error) {
    console.error("無法儲存待辦清單：", error);
    storageError.hidden = false;
    return false;
  }
}

function renderTodos() {
  list.replaceChildren();

  const visibleTodos = todos.filter((todo) => {
    if (activeFilter === "active") {
      return !todo.completed;
    }

    if (activeFilter === "completed") {
      return todo.completed;
    }

    return true;
  });

  for (const todo of visibleTodos) {
    const item = document.createElement("li");
    item.className = "todo-item";
    item.classList.toggle("is-completed", todo.completed);

    const checkbox = document.createElement("input");
    checkbox.className = "todo-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `標記「${todo.text}」為已完成`);
    checkbox.addEventListener("change", () => {
      todo.completed = checkbox.checked;
      saveTodos();
      renderTodos();
    });

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除「${todo.text}」`);
    deleteButton.addEventListener("click", () => {
      todos = todos.filter((itemTodo) => itemTodo.id !== todo.id);
      saveTodos();
      renderTodos();
    });

    item.append(checkbox, text, deleteButton);
    list.append(item);
  }

  const incompleteCount = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${incompleteCount} 項`;
  emptyMessage.hidden = visibleTodos.length > 0;

  if (activeFilter === "active") {
    emptyMessage.textContent = "目前沒有未完成的待辦事項。";
  } else if (activeFilter === "completed") {
    emptyMessage.textContent = "目前沒有已完成的待辦事項。";
  } else {
    emptyMessage.textContent = "還沒有任何待辦事項,新增一個吧!";
  }
}

function updateFilterButtons() {
  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
  }
}

themeToggle.addEventListener("click", () => {
  activeTheme = activeTheme === "dark" ? "light" : "dark";
  savedTheme = activeTheme;
  applyTheme(activeTheme);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, activeTheme);
    storageError.hidden = true;
  } catch (error) {
    console.error("無法儲存主題設定：", error);
    storageError.hidden = false;
  }
});

colorSchemePreference.addEventListener("change", (event) => {
  if (savedTheme === null) {
    activeTheme = event.matches ? "dark" : "light";
    applyTheme(activeTheme);
  }
});

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    updateFilterButtons();

    try {
      localStorage.setItem(FILTER_STORAGE_KEY, activeFilter);
      storageError.hidden = true;
    } catch (error) {
      console.error("無法儲存篩選設定：", error);
      storageError.hidden = false;
    }

    renderTodos();
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) {
    input.value = "";
    return;
  }

  todos.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false,
  });

  saveTodos();
  renderTodos();
  form.reset();
  input.focus();
});

applyTheme(activeTheme);
updateFilterButtons();
renderTodos();

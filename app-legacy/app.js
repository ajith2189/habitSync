const API = "/odata/v4/catalog";

const habitList = document.getElementById("habitList");
const statusMessage = document.getElementById("status");
const refreshButton = document.getElementById("refreshButton");

// Your backend currently uses CAP mock authentication.
const username = "bob"; // Temporary development user

function authHeaders() {
  return {
    Authorization: `Basic ${btoa(username + ":")}`,
    "Content-Type": "application/json"
  };
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...authHeaders(),
      ...options.headers
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`HTTP ${response.status}: ${body}`);
  }

  return response.json();
}

async function getStats(habitId) {
  return request(`${API}/getHabitStats`, {
    method: "POST",
    body: JSON.stringify({ habit_ID: habitId })
  });
}

async function toggleCompletion(habitId, button) {
  button.disabled = true;

  try {
    const result = await request(`${API}/habitCompletion`, {
      method: "POST",
      body: JSON.stringify({ habit_ID: habitId })
    });

    statusMessage.textContent = result.value;
    await loadHabits();
  } catch (error) {
    statusMessage.textContent = error.message;
    statusMessage.className = "error";
  } finally {
    button.disabled = false;
  }
}

function createHabitCard(habit, stats) {
  const card = document.createElement("article");
  card.className = "habit-card";

  const title = document.createElement("h3");
  title.textContent = habit.name || "Untitled habit";

  const description = document.createElement("p");
  description.className = "description";
  description.textContent = habit.description || "Build consistency, one day at a time.";

  const statGrid = document.createElement("div");
  statGrid.className = "stats";

  const items = [
    ["Completion", `${Number(stats.completionPercentage || 0).toFixed(2)}%`],
    ["Current streak", `${stats.currentStreak || 0} days`],
    ["Longest streak", `${stats.longestStreak || 0} days`],
    ["Total completions", stats.totalCompletions || 0]
  ];

  for (const [label, value] of items) {
    const item = document.createElement("div");
    item.className = "stat";

    const strong = document.createElement("strong");
    strong.textContent = value;

    const span = document.createElement("span");
    span.textContent = label;

    item.append(strong, span);
    statGrid.append(item);
  }

  const button = document.createElement("button");
  button.className = "complete-button";
  button.textContent = "Toggle today's completion";
  button.addEventListener("click", () => toggleCompletion(habit.ID, button));

  card.append(title, description, statGrid, button);
  return card;
}

async function loadHabits() {
  refreshButton.disabled = true;
  statusMessage.className = "";
  statusMessage.textContent = "Loading habits...";
  habitList.replaceChildren();

  try {
    const data = await request(`${API}/Habits`);
    const habits = (data.value || []).filter(habit => !habit.archived);

    if (habits.length === 0) {
      statusMessage.textContent = "No habits found yet.";
      return;
    }

    const cards = await Promise.all(
      habits.map(async habit => ({
        habit,
        stats: await getStats(habit.ID)
      }))
    );

    for (const { habit, stats } of cards) {
      habitList.append(createHabitCard(habit, stats));
    }

    statusMessage.textContent = `${habits.length} habit(s) loaded.`;
  } catch (error) {
    statusMessage.className = "error";
    statusMessage.textContent = `Could not load habits: ${error.message}`;
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener("click", loadHabits);
loadHabits();

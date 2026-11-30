// Runs in the browser: calls the TaskFlow public API (allowed by CORS) and replaces the table rows.
const rows = document.getElementById('rows');
const status = document.getElementById('status');

function row(p) {
  const tr = document.createElement('tr');
  for (const value of [p.name, p.status.replace('_', ' '), `${p.doneTasks}/${p.totalTasks}`, `${p.progress}%`]) {
    const td = document.createElement('td');
    td.textContent = value; // textContent: never interpreted as HTML
    tr.appendChild(td);
  }
  return tr;
}

document.getElementById('refresh').addEventListener('click', async () => {
  status.textContent = 'Loading…';
  try {
    const response = await fetch(`${window.TASKFLOW_API}/api/public/stats`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    rows.replaceChildren(...data.projects.map(row));
    status.textContent = `Live data loaded from the API (generated at ${data.generatedAt}).`;
  } catch (error) {
    status.textContent = `Could not reach the API (${error.message}). Prebuilt data is still shown.`;
  }
});

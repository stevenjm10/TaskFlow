// Creates the schema and inserts initial data. Usage: npm run db:init
// Every container runs this script when it starts (docker/entrypoint.sh). A PostgreSQL
// advisory lock makes instances that start at the same time take turns, so the schema
// and the seed data are never applied by two instances at once.
import { readFile } from 'node:fs/promises';
import { getPool } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/password.js';

const LOCK_NAME = 'taskflow_db_init';

const required = ['SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD', 'SEED_MEMBER_EMAIL', 'SEED_MEMBER_PASSWORD'];
for (const name of required) {
  if (!process.env[name]) {
    console.error(`Missing environment variable ${name} (see .env.example)`);
    process.exit(1);
  }
}

const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');

const projects = [
  ['University website redesign', 'New responsive website for the faculty.', 'active', 'admin', '2027-01-30'],
  ['Library inventory system', 'Track books, loans and returns.', 'planned', 'member', '2027-03-15'],
  ['Network monitoring dashboard', 'Dashboard for campus switches and links.', 'on_hold', 'admin', null],
  ['Student onboarding portal', 'Guides and forms for new students.', 'completed', 'member', '2026-10-01'],
];

const tasksByProject = [
  [
    ['Define site map', 'done', 'high'],
    ['Build home page', 'in_progress', 'high'],
    ['Accessibility review', 'todo', 'medium'],
    ['Deploy staging server', 'todo', 'low'],
  ],
  [
    ['Gather requirements with librarians', 'todo', 'high'],
    ['Design the data model', 'todo', 'medium'],
  ],
  [['Inventory of switches', 'done', 'medium'], ['Choose metrics', 'todo', 'low']],
  [['Write onboarding guide', 'done', 'medium'], ['Publish forms', 'done', 'low']],
];

async function addUser(client, name, email, password, role) {
  const hash = await hashPassword(password);
  const r = await client.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
    [name, email.toLowerCase(), hash, role],
  );
  return r.rows[0].id;
}

// Inserts the demo data in one transaction: all of it or nothing.
async function seed(client) {
  const { rows } = await client.query('SELECT count(*)::int AS n FROM users');
  if (rows[0].n > 0) {
    console.log('Users already exist, seed skipped');
    return;
  }

  await client.query('BEGIN');
  try {
    const owners = {
      admin: await addUser(client, 'Admin User', process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD, 'admin'),
      member: await addUser(client, 'Member User', process.env.SEED_MEMBER_EMAIL, process.env.SEED_MEMBER_PASSWORD, 'member'),
    };

    for (const [i, [name, description, status, owner, dueDate]] of projects.entries()) {
      const r = await client.query(
        'INSERT INTO projects (name, description, status, owner_id, due_date) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [name, description, status, owners[owner], dueDate],
      );
      for (const [title, taskStatus, priority] of tasksByProject[i]) {
        await client.query(
          'INSERT INTO tasks (project_id, title, status, priority, assignee_id) VALUES ($1, $2, $3, $4, $5)',
          [r.rows[0].id, title, taskStatus, priority, i % 2 === 0 ? owners.member : owners.admin],
        );
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
  console.log('Seed data inserted (2 users, 4 projects, 10 tasks)');
}

const pool = getPool();
const client = await pool.connect();
try {
  console.log('Waiting for the database init lock...');
  await client.query('SELECT pg_advisory_lock(hashtext($1))', [LOCK_NAME]);
  await client.query(schema);
  console.log('Schema applied');
  await seed(client);
} finally {
  await client.query('SELECT pg_advisory_unlock(hashtext($1))', [LOCK_NAME]).catch(() => {});
  client.release();
  await pool.end();
}
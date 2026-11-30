// Minimal GraphQL schema: one query and one mutation over the same database.
import { buildSchema } from 'graphql';
import { getProjectsSummary, getProjectStatus, listTasks, createTask, getProject } from './data.js';
import { validateTask, PROJECT_STATUSES, positiveInt } from './validation.js';

export const schema = buildSchema(`
  type Task {
    id: ID!
    title: String!
    status: String!
    priority: String!
    projectId: ID!
  }

  type Project {
    id: ID!
    name: String!
    status: String!
    totalTasks: Int!
    doneTasks: Int!
    progress: Int!
    tasks: [Task!]!
  }

  type Query {
    "Projects with their progress, optionally filtered by status"
    projects(status: String): [Project!]!
    project(id: ID!): Project
  }

  type Mutation {
    "Creates a task in a project"
    createTask(projectId: ID!, title: String!, priority: String): Task!
  }
`);

function toTask(t) {
  return { id: t.id, title: t.title, status: t.status, priority: t.priority, projectId: t.project_id };
}

function toProject(p) {
  return {
    id: p.id,
    name: p.name,
    status: p.status,
    totalTasks: p.total_tasks,
    doneTasks: p.done_tasks,
    progress: p.progress,
    tasks: async () => {
      const { items } = await listTasks({ projectId: p.id, offset: 0, pageSize: 50 });
      return items.map(toTask);
    },
  };
}

export const rootValue = {
  projects: async ({ status }) => {
    if (status && !PROJECT_STATUSES.includes(status)) throw new Error('Invalid status');
    const all = await getProjectsSummary();
    return all.filter((p) => !status || p.status === status).map(toProject);
  },
  project: async ({ id }) => {
    const projectId = positiveInt(id);
    if (!projectId) throw new Error('Invalid id');
    const p = await getProjectStatus(projectId);
    return p ? toProject(p) : null;
  },
  createTask: async ({ projectId, title, priority }) => {
    const { data, errors } = validateTask({ project_id: projectId, title, priority });
    if (errors) throw new Error(Object.values(errors).join('; '));
    if (!(await getProject(data.project_id))) throw new Error('Project not found');
    return toTask(await createTask(data));
  },
};

// Service A - "stats service": exposes project statistics over gRPC.
// It reads the same PostgreSQL database used by the web application.
import { grpc, taskflow } from './load.mjs';
import { getProjectStatus, getProjectsSummary } from '../src/lib/data.js';

const port = process.env.GRPC_PORT || 50051;

function toMessage(p) {
  return {
    id: p.id,
    name: p.name,
    status: p.status,
    total_tasks: p.total_tasks,
    done_tasks: p.done_tasks,
    progress: p.progress,
  };
}

const server = new grpc.Server();
server.addService(taskflow.TaskStats.service, {
  async GetProjectStats(call, callback) {
    const id = call.request.project_id;
    if (!Number.isInteger(id) || id <= 0) {
      return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'project_id must be a positive integer' });
    }
    try {
      const project = await getProjectStatus(id);
      if (!project) return callback({ code: grpc.status.NOT_FOUND, message: `Project ${id} not found` });
      callback(null, toMessage(project));
    } catch (error) {
      console.error(error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal error' });
    }
  },
  async ListProjectStats(call) {
    try {
      for (const project of await getProjectsSummary()) call.write(toMessage(project));
      call.end();
    } catch (error) {
      console.error(error);
      call.destroy({ code: grpc.status.INTERNAL, message: 'Internal error' });
    }
  },
});

server.bindAsync(`127.0.0.1:${port}`, grpc.ServerCredentials.createInsecure(), (error) => {
  if (error) throw error;
  console.log(`gRPC stats service listening on 127.0.0.1:${port}`);
});

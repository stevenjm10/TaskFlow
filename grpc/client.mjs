// Service B - "report service": calls the stats service through gRPC and prints a report.
// Usage: npm run grpc:client -- [projectId]
import { grpc, taskflow } from './load.mjs';

const address = `127.0.0.1:${process.env.GRPC_PORT || 50051}`;
const client = new taskflow.TaskStats(address, grpc.credentials.createInsecure());
const projectId = Number(process.argv[2] || 1);

function getProjectStats(id) {
  return new Promise((resolve, reject) => {
    client.GetProjectStats({ project_id: id }, { deadline: Date.now() + 5000 }, (error, response) =>
      error ? reject(error) : resolve(response),
    );
  });
}

try {
  console.log(`Unary call GetProjectStats(project_id=${projectId}):`);
  console.log(await getProjectStats(projectId));
} catch (error) {
  console.log(`  gRPC error ${error.code} (${grpc.status[error.code]}): ${error.details}`);
}

console.log('\nServer streaming call ListProjectStats():');
const stream = client.ListProjectStats({});
stream.on('data', (p) => console.log(`  #${p.id} ${p.name.padEnd(32)} ${p.status.padEnd(10)} ${p.done_tasks}/${p.total_tasks} (${p.progress}%)`));
stream.on('error', (error) => console.error('stream error:', error.details));
stream.on('end', () => client.close());

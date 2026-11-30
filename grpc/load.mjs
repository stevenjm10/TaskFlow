import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const definition = protoLoader.loadSync(new URL('./proto/taskstats.proto', import.meta.url).pathname, {
  keepCase: true,
  longs: Number,
  defaults: true,
});

export const { taskflow } = grpc.loadPackageDefinition(definition);
export { grpc };

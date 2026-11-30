import { timingSafeEqual } from 'node:crypto';
import { handler } from '@/lib/http';
import { wsdl, fault, statusResponse, parseProjectId } from '@/lib/soap';
import { getProjectStatus } from '@/lib/data';

const XML = { 'Content-Type': 'text/xml; charset=utf-8' };

function validKey(received) {
  const expected = process.env.SOAP_API_KEY || '';
  const a = Buffer.from(String(received || ''));
  const b = Buffer.from(expected);
  return expected.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

// GET ?wsdl returns the service contract.
export const GET = handler(async (request) => {
  if (!request.nextUrl.searchParams.has('wsdl')) {
    return new Response('Append ?wsdl to get the service contract', { status: 400 });
  }
  const endpoint = new URL('/api/soap/project-status', request.url).toString();
  return new Response(wsdl(endpoint), { headers: XML });
});

export const POST = handler(async (request) => {
  if (!validKey(request.headers.get('x-api-key'))) {
    return new Response(fault('Client', 'Invalid or missing API key'), { status: 401, headers: XML });
  }
  const xml = await request.text();
  if (xml.length > 10_000) {
    return new Response(fault('Client', 'Request is too large'), { status: 413, headers: XML });
  }
  const { projectId, error } = parseProjectId(xml);
  if (error) return new Response(fault('Client', error), { status: 400, headers: XML });
  const project = await getProjectStatus(projectId);
  if (!project) return new Response(fault('Client', 'Project not found'), { status: 404, headers: XML });
  return new Response(statusResponse(project), { headers: XML });
});

// SOAP client: downloads the WSDL and calls the GetProjectStatus operation.
// Usage: npm run soap:client -- [projectId]   (requires SOAP_API_KEY in the environment or .env)
if (!process.env.SOAP_API_KEY) {
  try {
    process.loadEnvFile('.env');
  } catch {}
}

const base = process.env.APP_ORIGIN || 'http://localhost:3000';
const endpoint = `${base}/api/soap/project-status`;
const projectId = process.argv[2] || '1';

const wsdl = await fetch(`${endpoint}?wsdl`).then((r) => r.text());
const operation = wsdl.match(/<operation name="(\w+)"/)?.[1];
const soapAction = wsdl.match(/soapAction="([^"]+)"/)?.[1];
console.log(`WSDL downloaded: operation=${operation}, soapAction=${soapAction}\n`);

const request = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tns="urn:taskflow:project-status">
  <soap:Body>
    <tns:GetProjectStatusRequest>
      <tns:projectId>${Number(projectId)}</tns:projectId>
    </tns:GetProjectStatusRequest>
  </soap:Body>
</soap:Envelope>`;

const response = await fetch(endpoint, {
  method: 'POST',
  headers: {
    'Content-Type': 'text/xml; charset=utf-8',
    SOAPAction: soapAction,
    'X-API-Key': process.env.SOAP_API_KEY || '',
  },
  body: request,
});
const xml = await response.text();
console.log(`HTTP ${response.status}\n${xml}\n`);

const value = (tag) => xml.match(new RegExp(`<tns:${tag}>([^<]*)</tns:${tag}>`))?.[1];
if (response.ok) {
  console.log(`Parsed: project "${value('name')}" is ${value('status')} with ${value('doneTasks')}/${value('totalTasks')} tasks done (${value('progress')}%)`);
} else {
  console.log(`Fault: ${xml.match(/<faultstring>([^<]*)<\/faultstring>/)?.[1]}`);
}

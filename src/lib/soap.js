// SOAP 1.1 "ProjectStatusService" (document/literal). The WSDL contract is served at
// GET /api/soap/project-status?wsdl and describes the single operation GetProjectStatus.
export const SOAP_NS = 'urn:taskflow:project-status';

export function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function wsdl(endpoint) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<definitions name="ProjectStatusService"
  targetNamespace="${SOAP_NS}"
  xmlns="http://schemas.xmlsoap.org/wsdl/"
  xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/"
  xmlns:tns="${SOAP_NS}"
  xmlns:xsd="http://www.w3.org/2001/XMLSchema">

  <types>
    <xsd:schema targetNamespace="${SOAP_NS}" elementFormDefault="qualified">
      <xsd:element name="GetProjectStatusRequest">
        <xsd:complexType>
          <xsd:sequence>
            <xsd:element name="projectId" type="xsd:int"/>
          </xsd:sequence>
        </xsd:complexType>
      </xsd:element>
      <xsd:element name="GetProjectStatusResponse">
        <xsd:complexType>
          <xsd:sequence>
            <xsd:element name="id" type="xsd:int"/>
            <xsd:element name="name" type="xsd:string"/>
            <xsd:element name="status" type="xsd:string"/>
            <xsd:element name="totalTasks" type="xsd:int"/>
            <xsd:element name="doneTasks" type="xsd:int"/>
            <xsd:element name="progress" type="xsd:int"/>
          </xsd:sequence>
        </xsd:complexType>
      </xsd:element>
    </xsd:schema>
  </types>

  <message name="GetProjectStatusInput">
    <part name="parameters" element="tns:GetProjectStatusRequest"/>
  </message>
  <message name="GetProjectStatusOutput">
    <part name="parameters" element="tns:GetProjectStatusResponse"/>
  </message>

  <portType name="ProjectStatusPortType">
    <operation name="GetProjectStatus">
      <input message="tns:GetProjectStatusInput"/>
      <output message="tns:GetProjectStatusOutput"/>
    </operation>
  </portType>

  <binding name="ProjectStatusBinding" type="tns:ProjectStatusPortType">
    <soap:binding style="document" transport="http://schemas.xmlsoap.org/soap/http"/>
    <operation name="GetProjectStatus">
      <soap:operation soapAction="${SOAP_NS}#GetProjectStatus"/>
      <input><soap:body use="literal"/></input>
      <output><soap:body use="literal"/></output>
    </operation>
  </binding>

  <service name="ProjectStatusService">
    <port name="ProjectStatusPort" binding="tns:ProjectStatusBinding">
      <soap:address location="${escapeXml(endpoint)}"/>
    </port>
  </service>
</definitions>`;
}

export function envelope(body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tns="${SOAP_NS}">
  <soap:Body>
${body}
  </soap:Body>
</soap:Envelope>`;
}

export function fault(code, message) {
  return envelope(`    <soap:Fault>
      <faultcode>soap:${code}</faultcode>
      <faultstring>${escapeXml(message)}</faultstring>
    </soap:Fault>`);
}

export function statusResponse(p) {
  return envelope(`    <tns:GetProjectStatusResponse>
      <tns:id>${p.id}</tns:id>
      <tns:name>${escapeXml(p.name)}</tns:name>
      <tns:status>${escapeXml(p.status)}</tns:status>
      <tns:totalTasks>${p.total_tasks}</tns:totalTasks>
      <tns:doneTasks>${p.done_tasks}</tns:doneTasks>
      <tns:progress>${p.progress}</tns:progress>
    </tns:GetProjectStatusResponse>`);
}

// Extracts projectId from the request envelope. DTDs are rejected, so no external
// entities are ever processed (XXE prevention).
export function parseProjectId(xml) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) return { error: 'DTDs are not allowed' };
  if (!/GetProjectStatusRequest/.test(xml)) return { error: 'Unknown operation' };
  const match = xml.match(/<(?:\w+:)?projectId>\s*(\d{1,9})\s*<\/(?:\w+:)?projectId>/);
  if (!match) return { error: 'projectId must be a positive integer' };
  return { projectId: Number(match[1]) };
}

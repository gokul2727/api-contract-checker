'use strict';

// Compares two OpenAPI 3 documents (JSON) and returns a list of changes.
// Each change has: severity ('breaking' | 'warning' | 'non-breaking'),
// operation (for example 'GET /books'), location, and message.

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function resolveRef(spec, schema) {
  let current = schema || {};
  let guard = 0;
  while (current.$ref && guard++ < 20) {
    const parts = current.$ref.replace(/^#\//, '').split('/');
    current = parts.reduce((node, key) => (node ? node[key] : undefined), spec) || {};
  }
  return current;
}

// Turns a schema into a flat map such as { 'price': {type, required, enum}, 'items[].id': {...} }.
function flatten(spec, schema, prefix = '', required = true, depth = 0, out = {}) {
  const s = resolveRef(spec, schema);
  if (depth > 6) return out;
  if (s.type === 'array') {
    if (prefix) out[prefix] = { type: 'array', required, enum: undefined };
    flatten(spec, s.items, `${prefix}[]`, true, depth + 1, out);
    return out;
  }
  if (s.type === 'object' || s.properties) {
    if (prefix) out[prefix] = { type: 'object', required, enum: undefined };
    const requiredList = s.required || [];
    for (const [name, child] of Object.entries(s.properties || {})) {
      const childPath = prefix ? `${prefix}.${name}` : name;
      flatten(spec, child, childPath, requiredList.includes(name), depth + 1, out);
    }
    return out;
  }
  if (prefix) out[prefix] = { type: s.type || 'unknown', required, enum: s.enum };
  return out;
}

function getOperations(spec) {
  const ops = {};
  for (const [path, item] of Object.entries(spec.paths || {})) {
    for (const method of METHODS) {
      if (!item[method]) continue;
      const op = item[method];
      const params = {};
      for (const p of [...(item.parameters || []), ...(op.parameters || [])]) {
        const resolved = resolveRef(spec, p);
        const schema = resolveRef(spec, resolved.schema);
        params[`${resolved.in}:${resolved.name}`] = {
          required: Boolean(resolved.required),
          type: schema.type || 'unknown',
          enum: schema.enum
        };
      }
      const bodyContent = op.requestBody && resolveRef(spec, op.requestBody).content;
      const bodySchema = bodyContent && bodyContent['application/json'] && bodyContent['application/json'].schema;
      const responses = {};
      for (const [status, response] of Object.entries(op.responses || {})) {
        const content = resolveRef(spec, response).content;
        const schema = content && content['application/json'] && content['application/json'].schema;
        responses[status] = schema ? flatten(spec, schema) : {};
      }
      ops[`${method.toUpperCase()} ${path}`] = {
        params,
        body: bodySchema ? flatten(spec, bodySchema) : {},
        hasBody: Boolean(bodySchema),
        responses
      };
    }
  }
  return ops;
}

function compareSpecs(oldSpec, newSpec) {
  const changes = [];
  const add = (severity, operation, location, message) =>
    changes.push({ severity, operation, location, message });

  const oldOps = getOperations(oldSpec);
  const newOps = getOperations(newSpec);

  for (const key of Object.keys(oldOps)) {
    if (!newOps[key]) add('breaking', key, 'operation', 'Endpoint was removed.');
  }
  for (const key of Object.keys(newOps)) {
    if (!oldOps[key]) add('non-breaking', key, 'operation', 'New endpoint was added.');
  }

  for (const key of Object.keys(oldOps)) {
    if (!newOps[key]) continue;
    const before = oldOps[key];
    const after = newOps[key];

    // Parameters
    for (const [name, p] of Object.entries(before.params)) {
      const q = after.params[name];
      if (!q) {
        add('warning', key, `parameter ${name}`, 'Parameter was removed. Clients that still send it may be rejected.');
        continue;
      }
      if (p.type !== q.type) add('breaking', key, `parameter ${name}`, `Type changed from ${p.type} to ${q.type}.`);
      if (!p.required && q.required) add('breaking', key, `parameter ${name}`, 'Parameter became required.');
      compareEnums('request', p.enum, q.enum, key, `parameter ${name}`, add);
    }
    for (const [name, q] of Object.entries(after.params)) {
      if (before.params[name]) continue;
      if (q.required) add('breaking', key, `parameter ${name}`, 'New required parameter was added.');
      else add('non-breaking', key, `parameter ${name}`, 'New optional parameter was added.');
    }

    // Request body
    for (const [name, p] of Object.entries(before.body)) {
      const q = after.body[name];
      if (!q) {
        add('warning', key, `request field ${name}`, 'Request field was removed. Clients that still send it may be rejected.');
        continue;
      }
      if (p.type !== q.type) add('breaking', key, `request field ${name}`, `Type changed from ${p.type} to ${q.type}.`);
      if (!p.required && q.required) add('breaking', key, `request field ${name}`, 'Field became required.');
      compareEnums('request', p.enum, q.enum, key, `request field ${name}`, add);
    }
    for (const [name, q] of Object.entries(after.body)) {
      if (before.body[name]) continue;
      if (q.required) add('breaking', key, `request field ${name}`, 'New required request field was added.');
      else add('non-breaking', key, `request field ${name}`, 'New optional request field was added.');
    }

    // Responses
    for (const status of Object.keys(before.responses)) {
      if (!(status in after.responses)) {
        add('warning', key, `response ${status}`, 'Response status code was removed.');
        continue;
      }
      const b = before.responses[status];
      const a = after.responses[status];
      for (const [name, p] of Object.entries(b)) {
        const q = a[name];
        if (!q) {
          add('breaking', key, `response ${status} field ${name}`, 'Response field was removed.');
          continue;
        }
        if (p.type !== q.type) add('breaking', key, `response ${status} field ${name}`, `Type changed from ${p.type} to ${q.type}.`);
        if (p.required && !q.required) add('breaking', key, `response ${status} field ${name}`, 'Field is no longer guaranteed to be present.');
        compareEnums('response', p.enum, q.enum, key, `response ${status} field ${name}`, add);
      }
      for (const name of Object.keys(a)) {
        if (!b[name]) add('non-breaking', key, `response ${status} field ${name}`, 'New response field was added.');
      }
    }
    for (const status of Object.keys(after.responses)) {
      if (!(status in before.responses)) add('non-breaking', key, `response ${status}`, 'New response status code was added.');
    }
  }

  return changes;
}

function compareEnums(side, oldEnum, newEnum, operation, location, add) {
  if (!oldEnum || !newEnum) return;
  const removed = oldEnum.filter((v) => !newEnum.includes(v));
  const added = newEnum.filter((v) => !oldEnum.includes(v));
  if (side === 'request') {
    if (removed.length) add('breaking', operation, location, `Allowed values removed: ${removed.join(', ')}.`);
    if (added.length) add('non-breaking', operation, location, `Allowed values added: ${added.join(', ')}.`);
  } else {
    if (added.length) add('warning', operation, location, `New values may be returned: ${added.join(', ')}. Clients may not expect them.`);
    if (removed.length) add('non-breaking', operation, location, `Values no longer returned: ${removed.join(', ')}.`);
  }
}

module.exports = { compareSpecs, getOperations };

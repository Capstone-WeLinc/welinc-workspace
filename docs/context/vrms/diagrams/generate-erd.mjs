#!/usr/bin/env node
// Builds the VRMS data diagrams from welinc-backend-vrms/prisma/schema.prisma, so they never drift
// from the schema by hand:
//   4.5.2a..f-*.puml            the physical schema in six areas: every column, SQL type and key
//   4.5.1a..e-*.puml            the logical ERD in five subject areas (keys plus main attributes, crow's foot)
//
//   node docs/context/vrms/diagrams/generate-erd.mjs [path/to/schema.prisma]
// Then render the .puml files with PlantUML (see README in this folder).

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const schemaFile = process.argv[2] ?? path.join(root, 'welinc-backend-vrms/prisma/schema.prisma');
const src = readFileSync(schemaFile, 'utf8').replace(/\/\/[^\n]*/g, '');

const blocks = [...src.matchAll(/^(model|enum)\s+(\w+)\s*\{([\s\S]*?)^\}/gm)];
const enums = new Map();
const models = new Map();
for (const [, kind, name, body] of blocks) {
  const lines = body.split('\n').map((l) => l.trim()).filter(Boolean);
  if (kind === 'enum') enums.set(name, lines.filter((l) => !l.startsWith('@@')));
  else models.set(name, lines);
}

const BASE = { Int: 'integer', BigInt: 'bigint', Boolean: 'boolean', Float: 'double precision', Json: 'jsonb', Decimal: 'decimal(65,30)', DateTime: 'timestamp(3)', String: 'text', Bytes: 'bytea' };
const DB = { Uuid: 'uuid', Text: 'text', SmallInt: 'smallint', Integer: 'integer', Timestamptz: 'timestamptz', Timestamp: 'timestamp', Date: 'date' };

function sqlType(type, attrs) {
  const unsupported = type.match(/^Unsupported\("(.+)"\)$/);
  if (unsupported) return unsupported[1];
  const db = attrs.match(/@db\.(\w+)(?:\(([^)]*)\))?/);
  if (db) {
    const [, kind, args] = db;
    if (kind === 'VarChar') return `varchar(${args})`;
    if (kind === 'Char') return `char(${args})`;
    if (kind === 'Decimal') return `decimal(${args.replace(/\s/g, '')})`;
    const base = DB[kind] ?? kind.toLowerCase();
    return args ? `${base}(${args})` : base;
  }
  if (enums.has(type)) return type;
  return BASE[type] ?? type;
}

const tables = [];
const byModel = new Map();
for (const [name, lines] of models) {
  const table = { model: name, name: lines.find((l) => l.startsWith('@@map'))?.match(/"(.+)"/)[1] ?? name, columns: [], refs: [], uniques: [], pk: [] };
  const compositeId = lines.find((l) => l.startsWith('@@id'));
  for (const line of lines) {
    if (line.startsWith('@@')) {
      const u = line.match(/^@@unique\(\[([^\]]+)\]/);
      if (u) table.uniques.push(u[1].split(',').map((s) => s.trim()));
      continue;
    }
    const m = line.match(/^(\w+)\s+([\w]+(?:\("[^"]*"\))?)(\[\])?(\?)?\s*(.*)$/);
    if (!m) continue;
    const [, field, type, list, optional, attrs] = m;
    if (models.has(type)) {
      const rel = attrs.match(/@relation\([^)]*fields:\s*\[([^\]]+)\][^)]*references:\s*\[([^\]]+)\]/);
      if (rel) table.refs.push({ fields: rel[1].split(',').map((s) => s.trim()), target: type, targetFields: rel[2].split(',').map((s) => s.trim()), optional: Boolean(optional) });
      continue;
    }
    table.columns.push({
      field,
      name: attrs.match(/@map\("([^"]+)"\)/)?.[1] ?? field,
      type: sqlType(type, attrs) + (list ? '[]' : ''),
      optional: Boolean(optional),
      pk: /@id\b/.test(attrs),
      unique: /@unique\b/.test(attrs),
      isEnum: enums.has(type),
    });
  }
  if (compositeId) table.pk = compositeId.match(/\[([^\]]+)\]/)[1].split(',').map((s) => s.trim());
  else table.pk = table.columns.filter((c) => c.pk).map((c) => c.field);
  tables.push(table);
  byModel.set(name, table);
}

const col = (t, field) => t.columns.find((c) => c.field === field);
const fkFields = (t) => new Set(t.refs.flatMap((r) => r.fields));
const isOneToOne = (t, ref) => ref.fields.length === 1 && (col(t, ref.fields[0])?.unique || (t.pk.length === 1 && t.pk[0] === ref.fields[0]));

// PlantUML (IE notation)
const head = (title) => `@startuml\n!include _style.iuml\ntitle ${title}\nhide circle\nhide empty members\nskinparam linetype ortho\nskinparam class {\n  AttributeFontSize 10\n}\n`;

function entity(t, columns) {
  const fks = fkFields(t);
  const rows = columns.map((c) => {
    const key = t.pk.includes(c.field) ? '<<PK>> ' : '';
    const fk = fks.has(c.field) ? ' <<FK>>' : '';
    const star = c.optional ? '' : '* ';
    return `  ${star}${key}${c.name} : ${c.type}${fk}`;
  });
  const pkRows = rows.filter((_, i) => t.pk.includes(columns[i].field));
  const rest = rows.filter((_, i) => !t.pk.includes(columns[i].field));
  return `entity "${t.name}" as ${t.name} {\n${pkRows.join('\n')}\n  --\n${rest.join('\n')}\n}\n`;
}

// Both diagrams are split by subject area so each page stays readable. The logical ERD (4.5.1)
// shows keys plus up to 4 main attributes, without audit stamps; the physical schema (4.5.2) shows
// every column. A table owned by another area shows as a grey key-only stub where a relation needs
// it. The sync, settings and permission copy tables appear only in the physical schema's last
// area. A new table must be added to one area, or the run fails.
const NOT_BUSINESS = new Set(['vrms_people', 'role_permissions', 'permission_matrix', 'permission_sync_state', 'directory_sync_state', 'app_settings', 'settings_state', 'setting_changes']);
const AREAS = [
  ['a-repairs', 'Repairs and workshop', ['repair_tickets', 'vehicles', 'garages', 'person_garages', 'mechanics', 'drivers', 'ticket_assignments', 'transfer_requests', 'repair_issues', 'repair_issue_steps', 'repair_parts', 'attachments', 'outsourced_jobs', 'time_entries', 'audit_logs', 'ticket_views', 'issue_categories', 'vehicle_changes']],
  ['b-knowledge', 'Knowledge base', ['knowledge_entries', 'knowledge_entry_steps', 'knowledge_entry_parts', 'knowledge_components', 'knowledge_entry_truck_models', 'knowledge_entry_trucks', 'knowledge_entry_versions', 'knowledge_entry_drafts', 'knowledge_entry_changes', 'knowledge_suggestions', 'knowledge_offers', 'knowledge_feedback', 'knowledge_ticket_change_decisions', 'knowledge_synonym_groups']],
  ['c-ai', 'AI suggestions', ['knowledge_entry_embeddings', 'issue_embeddings', 'ai_jobs', 'ai_issue_suggestions', 'ai_flags', 'ai_drafts', 'ai_calls', 'ai_provider_state']],
  ['d-integrations', 'Integrations and notifications', ['referrals', 'expedite_requests', 'retirement_requests', 'repeat_alerts', 'register_requests', 'deliveries', 'notifications', 'notification_preferences', 'push_devices', 'push_sends']],
  ['e-reports-lists', 'Reports and managed lists', ['saved_reports', 'report_subscriptions', 'report_favorites', 'lookup_values', 'lookup_value_changes']],
];
const SYSTEM_AREA = ['f-system', 'People, permissions and settings', [...NOT_BUSINESS]];
const placed = new Set(AREAS.flatMap(([, , names]) => names));
const missing = tables.filter((t) => !NOT_BUSINESS.has(t.name) && !placed.has(t.name)).map((t) => t.name);
if (missing.length) throw new Error(`Add these tables to an ERD area: ${missing.join(', ')}`);
const byName = new Map(tables.map((t) => [t.name, t]));
const META = /^(created|updated|edited|deleted|purged|actor|.*ByUserId$|.*ByName$|.*ByEmail$|leaseOwner|leaseUntil|failingSince)/;
function area(names, title, columnsOf, skipSystem) {
  const own = new Set(names);
  const stubs = new Set();
  const rels = [];
  for (const t of tables) {
    if (!own.has(t.name)) continue; // a link into this area is drawn in the area that holds the child
    for (const r of t.refs) {
      const target = byModel.get(r.target);
      if (skipSystem && NOT_BUSINESS.has(target.name)) continue;
      if (!own.has(target.name)) stubs.add(target.name);
      rels.push(`${target.name} ${r.optional ? '|o' : '||'}--${isOneToOne(t, r) ? 'o|' : 'o{'} ${t.name}`);
    }
  }
  let out = head(title);
  for (const name of names) out += entity(byName.get(name), columnsOf(byName.get(name)));
  for (const name of stubs) {
    const t = byName.get(name);
    out += `entity "${t.name}" as ${t.name} #EEEEEE {\n${t.pk.map((f) => `  * <<PK>> ${col(t, f).name} : ${col(t, f).type}`).join('\n')}\n}\n`;
  }
  return `${out}${[...new Set(rels)].join('\n')}\n@enduml\n`;
}
const mainColumns = (t) => {
  const fks = fkFields(t);
  const keep = t.columns.filter((c) => t.pk.includes(c.field) || fks.has(c.field));
  return [...keep, ...t.columns.filter((c) => !keep.includes(c) && !META.test(c.field)).slice(0, 4)];
};
for (const [file, title, names] of AREAS) {
  const erd = area(names, `VRMS entity relationship diagram: ${title}`, mainColumns, true);
  writeFileSync(path.join(here, `4.5.1${file}.puml`), erd.replace('@startuml', `@startuml 4.5.1${file}`));
}
for (const [file, title, names] of [...AREAS, SYSTEM_AREA]) {
  const phys = area(names, `VRMS physical schema (PostgreSQL 16): ${title}`, (t) => t.columns, false);
  writeFileSync(path.join(here, `4.5.2${file}.puml`), phys.replace('@startuml', `@startuml 4.5.2${file}`));
}

console.log(`${tables.length} tables, ${enums.size} enums, ${tables.reduce((n, t) => n + t.refs.length, 0)} relations`);

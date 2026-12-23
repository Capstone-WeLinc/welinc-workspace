#!/usr/bin/env node
// Generate logical and physical VMMS ERDs from the operational Prisma schema.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const schemaFile = process.argv[2] ?? path.join(root, 'welinc-backend-vmms/prisma/schema.prisma');
const src = readFileSync(schemaFile, 'utf8').replace(/\/\/[^\n]*/g, '');
const blocks = [...src.matchAll(/^(model|enum)\s+(\w+)\s*\{([\s\S]*?)^\}/gm)];
const enums = new Set(blocks.filter((b) => b[1] === 'enum').map((b) => b[2]));
const models = new Map();
for (const [, kind, name, body] of blocks) if (kind === 'model') models.set(name, body.split('\n').map((s) => s.trim()).filter(Boolean));
const base = { Int: 'integer', BigInt: 'bigint', Boolean: 'boolean', Float: 'double precision', Json: 'jsonb', Decimal: 'decimal', DateTime: 'timestamp', String: 'text', Bytes: 'bytea' };
const dbTypes = { Uuid: 'uuid', Text: 'text', SmallInt: 'smallint', Integer: 'integer', Timestamptz: 'timestamptz', Timestamp: 'timestamp', Date: 'date' };
function scalarType(type, attrs) {
  const native = attrs.match(/@db\.(\w+)(?:\(([^)]*)\))?/);
  if (native) {
    const [, kind, args = ''] = native;
    const mapped = kind === 'VarChar' ? `varchar(${args})` : kind === 'Char' ? `char(${args})` : kind === 'Decimal' ? `decimal(${args.replace(/\s/g, '')})` : (dbTypes[kind] ?? kind.toLowerCase());
    return mapped;
  }
  return enums.has(type) ? type : (base[type] ?? type);
}
const tables = [];
for (const [model, lines] of models) {
  const tableName = lines.find((l) => l.startsWith('@@map'))?.match(/"([^"]+)"/)?.[1] ?? model;
  const columns = [];
  const refs = [];
  for (const line of lines) {
    if (line.startsWith('@@')) continue;
    const m = line.match(/^(\w+)\s+([\w]+)(\[\])?(\?)?\s*(.*)$/);
    if (!m) continue;
    const [, field, type, list, optional, attrs] = m;
    if (models.has(type)) {
      const rel = attrs.match(/@relation\([^)]*fields:\s*\[([^\]]+)\][^)]*references:\s*\[([^\]]+)\]/);
      if (rel) refs.push({ fields: rel[1].split(',').map((x) => x.trim()), target: type, optional: Boolean(optional) });
      continue;
    }
    columns.push({ field, name: attrs.match(/@map\("([^"]+)"\)/)?.[1] ?? field, type: `${scalarType(type, attrs)}${list ? '[]' : ''}`, optional: Boolean(optional), pk: /@id\b/.test(attrs), unique: /@unique\b/.test(attrs) });
  }
  const composite = lines.find((l) => l.startsWith('@@id'))?.match(/\[([^\]]+)\]/)?.[1].split(',').map((s) => s.trim());
  tables.push({ model, name: tableName, columns, refs, pk: composite ?? columns.filter((c) => c.pk).map((c) => c.field) });
}

const areas = [
  ['a-fleet-maintenance', 'Fleet and maintenance', ['vehicles','garages','outsourced_providers','mechanics','vehicle_audit_logs','checklist_templates','checklist_items','vehicle_maintenance_defaults','maintenance_schedules','maintenance_schedule_cancellations','maintenance_schedule_extensions','maintenance_schedule_extension_audits','maintenance_schedule_reschedule_audits','maintenance_log_edit_unlocks','maintenance_log_edit_audits','number_coding_calendar_state','number_coding_exceptions','number_coding_calendar_audits']],
  ['b-fuel', 'Fuel', ['fuel_stations','fuel_anomaly_settings','fuel_anomaly_threshold_audits','fuel_import_drafts','fuel_fill_ups','fuel_change_requests','fuel_anomalies','fuel_anomaly_attachments','fuel_receipt_attachments','fuel_audit_logs']],
  ['c-integrations', 'Integrations', ['vrms_repair_integration_states','vrms_repair_event_receipts','vrms_repair_odometer_reviews','vmms_repair_referrals','vrms_retirement_requests','vrms_retirement_decision_outbox','vrms_vehicle_register_requests','vrms_repeat_repair_alerts','vrms_repair_referral_event_receipts','bms_vehicle_availability_events','bms_fleet_change_events','bms_operational_handoffs','bms_maintenance_holds','bms_maintenance_events']],
  ['d-notifications', 'Notifications and reports', ['notifications','vmms_notification_preferences','vmms_push_devices','notification_deliveries','scheduled_fleet_reports','maintenance_notifications']],
  ['e-costing', 'Maintenance costing', ['maintenance_costing_settings','maintenance_costing_vehicle_thresholds','maintenance_costing_threshold_audit','maintenance_costing_vehicle_threshold_audit','maintenance_costing_export_audit']],
  ['f-system', 'Directory and system support', ['directory_sync_state','vmms_people','workflow_history_events','help_progress']],
];
const byName = new Map(tables.map((t) => [t.name, t]));
const placed = new Set(areas.flatMap(([, , names]) => names));
const missing = tables.filter((t) => !placed.has(t.name)).map((t) => t.name);
const absent = [...placed].filter((n) => !byName.has(n));
if (missing.length || absent.length) throw new Error(`ERD area mapping mismatch. Unassigned: ${missing.join(', ') || 'none'}. Missing from schema: ${absent.join(', ') || 'none'}`);
const byModel = new Map(tables.map((t) => [t.model, t]));
const fkFields = (t) => new Set(t.refs.flatMap((r) => r.fields));
const safe = (s) => s.replace(/[^A-Za-z0-9_]/g, '_');
const meta = /^(created|updated|edited|deleted|actor|.*By(UserId|Name|Email)$)/i;
function emit(areaNames, title, logical) {
  const owned = new Set(areaNames);
  const stubs = new Set();
  const rels = [];
  let out = `@startuml\n!include _style.iuml\ntitle VMMS ${logical ? 'logical ERD' : 'physical schema'}: ${title}\nhide circle\nhide empty members\nskinparam linetype ortho\n`;
  for (const name of areaNames) {
    const t = byName.get(name); const fks = fkFields(t);
    let cols = logical ? t.columns.filter((c) => t.pk.includes(c.field) || fks.has(c.field) || (!meta.test(c.field))).slice(0, 8) : t.columns;
    if (logical) for (const pk of t.pk) if (!cols.some((c) => c.field === pk)) cols.unshift(t.columns.find((c) => c.field === pk));
    const rows = cols.map((c) => `  ${t.pk.includes(c.field) ? '* <<PK>> ' : ''}${c.optional ? '' : logical ? '' : '* '}${c.name} : ${c.type}${fks.has(c.field) ? ' <<FK>>' : ''}`);
    out += `entity "${t.name}" as ${safe(t.name)} {\n${rows.join('\n')}\n}\n`;
    for (const r of t.refs) {
      const target = byModel.get(r.target);
      if (!owned.has(target.name)) stubs.add(target.name);
      rels.push(`${safe(target.name)} ${r.optional ? '|o' : '||'}--o{ ${safe(t.name)}`);
    }
  }
  for (const name of stubs) { const t = byName.get(name); out += `entity "${name}" as ${safe(name)} #EEEEEE {\n${t.pk.map((f) => `  * <<PK>> ${t.columns.find((c) => c.field === f)?.name ?? f}`).join('\n')}\n}\n`; }
  out += `${[...new Set(rels)].join('\n')}\n@enduml\n`;
  return out;
}
for (const [suffix, title, names] of areas) {
  writeFileSync(path.join(here, `4.5.1${suffix}.puml`), emit(names, title, true));
  writeFileSync(path.join(here, `4.5.2${suffix}.puml`), emit(names, title, false));
}
console.log(`Generated logical and physical ERDs for ${tables.length} VMMS models across ${areas.length} areas.`);

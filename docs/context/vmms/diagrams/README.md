# VMMS diagrams

This catalog mirrors the diagram deliverables used by VRMS, with VMMS-owned content checked against VMMS code, schemas, specs, and the workspace integration contract. Each source is editable. PNGs are rendered exports and should be regenerated after source changes.

| Section | Diagram | Editable source | Rendered preview |
|---|---|---|---|
| Figure 20 | Database schema design overview | [SVG](figure-20-database-schema-design.svg) | [SVG](figure-20-database-schema-design.svg) |
| 1.1 | System architecture | [Draw.io](1.1-system-architecture.drawio) | [PNG](1.1-system-architecture.png) |
| 4.2.1 | System context | [Draw.io](4.2.1-context.drawio) | [PNG](4.2.1-context.png) |
| 4.3.1 | Maintenance scheduling, current flow | [Draw.io](4.3.1-bpmn-as-is.drawio) | [PNG](4.3.1-bpmn-as-is.png) |
| 4.3.2 | Maintenance scheduling, BMS schedule-feed flow | [Draw.io](4.3.2-bpmn-to-be.drawio) | [PNG](4.3.2-bpmn-to-be.png) |
| 4.3.3 | VMMS user and operational flow | [Draw.io](4.3.3-vmms-operational-flow.drawio) | [PNG](4.3.3-vmms-operational-flow.png) ([Markdown flowchart](4.3.3-vmms-operational-flow.md)) |
| 4.4.1 | Component architecture | [PlantUML](4.4.1-component.puml) | [PNG](4.4.1-component.png) |
| 4.4.2 | Use cases | [PlantUML](4.4.2-use-case.puml) | [PNG](4.4.2-use-case.png) |
| 4.4.2 | Domain classes | [PlantUML](4.4.2-class.puml) | [PNG](4.4.2-class.png) |
| 4.4.2 | Notification classes | [PlantUML](4.4.2-class-notifications.puml) | [PNG](4.4.2-class-notifications.png) |
| 4.4.2 | Service classes | [PlantUML](4.4.2-class-services.puml) | [PNG](4.4.2-class-services.png) |
| 4.4.2 | Create and publish sequence | [PlantUML](4.4.2-sequence-1-create-and-publish.puml) | [PNG](4.4.2-sequence-1-create-and-publish.png) |
| 4.4.2 | Work and review sequence | [PlantUML](4.4.2-sequence-2-work-and-review.puml) | [PNG](4.4.2-sequence-2-work-and-review.png) |
| 4.4.2 | Extension sequence | [PlantUML](4.4.2-sequence-3-extension.puml) | [PNG](4.4.2-sequence-3-extension.png) |
| 4.4.2 | Cancellation sequence | [PlantUML](4.4.2-sequence-4-cancellation.puml) | [PNG](4.4.2-sequence-4-cancellation.png) |
| 4.4.2 | VRMS referral sequence | [PlantUML](4.4.2-sequence-5-vrms-referral.puml) | [PNG](4.4.2-sequence-5-vrms-referral.png) |
| 4.4.2 | Notifications sequence | [PlantUML](4.4.2-sequence-6-notifications.puml) | [PNG](4.4.2-sequence-6-notifications.png) |
| 4.4.2 | Log unlock sequence | [PlantUML](4.4.2-sequence-7-log-unlock.puml) | [PNG](4.4.2-sequence-7-log-unlock.png) |
| 4.5.1 | Logical ERD: fleet and maintenance | [PlantUML](4.5.1a-fleet-maintenance.puml) | [PNG](4.5.1a-fleet-maintenance.png) |
| 4.5.1 | Logical ERD: fuel | [PlantUML](4.5.1b-fuel.puml) | [PNG](4.5.1b-fuel.png) |
| 4.5.1 | Logical ERD: integrations | [PlantUML](4.5.1c-integrations.puml) | [PNG](4.5.1c-integrations.png) |
| 4.5.1 | Logical ERD: notifications | [PlantUML](4.5.1d-notifications.puml) | [PNG](4.5.1d-notifications.png) |
| 4.5.1 | Logical ERD: costing | [PlantUML](4.5.1e-costing.puml) | [PNG](4.5.1e-costing.png) |
| 4.5.1 | Logical ERD: system support | [PlantUML](4.5.1f-system.puml) | [PNG](4.5.1f-system.png) |
| 4.5.2 | Physical schema: fleet and maintenance | [PlantUML](4.5.2a-fleet-maintenance.puml) | [PNG](4.5.2a-fleet-maintenance.png) |
| 4.5.2 | Physical schema: fuel | [PlantUML](4.5.2b-fuel.puml) | [PNG](4.5.2b-fuel.png) |
| 4.5.2 | Physical schema: integrations | [PlantUML](4.5.2c-integrations.puml) | [PNG](4.5.2c-integrations.png) |
| 4.5.2 | Physical schema: notifications | [PlantUML](4.5.2d-notifications.puml) | [PNG](4.5.2d-notifications.png) |
| 4.5.2 | Physical schema: costing | [PlantUML](4.5.2e-costing.puml) | [PNG](4.5.2e-costing.png) |
| 4.5.2 | Physical schema: system support | [PlantUML](4.5.2f-system.puml) | [PNG](4.5.2f-system.png) |
| 4.5.4 | Data-flow diagram, level 0 | [Draw.io](4.5.4-dfd-level-0.drawio) | [PNG](4.5.4-dfd-level-0.png) |
| 4.5.4 | Data-flow diagram, level 1 | [Draw.io](4.5.4-dfd-level-1.drawio) | [PNG](4.5.4-dfd-level-1.png) |
| 4.6.2 | Deployment | [Draw.io](4.6.2-deployment.drawio) | [PNG](4.6.2-deployment.png) |
| 4.6.3 | Network and security | [Draw.io](4.6.3-network-security.drawio) | [PNG](4.6.3-network-security.png) |
| 4.6.4 | Cloud deployment | [Draw.io](4.6.4-cloud.drawio) | [PNG](4.6.4-cloud.png) |
| A.2.1 | Workspace and suite integration map | [Draw.io](A.2.1-integration-architecture.drawio) | [PNG](A.2.1-integration-architecture.png) |

## How these diagrams are made

- The context, BPMN, DFD, deployment, network, cloud, and integration diagrams are editable Draw.io XML. Their nodes and flows are authored from the current architecture, role boundaries, and integration specs. Process views use role lanes and explicit decision branches; architecture views distinguish clients, APIs, systems, stores, and trust boundaries. Edit the `.drawio` source in Draw.io; do not edit a PNG export.
- The component, use-case, sequence, and class diagrams are PlantUML source. They are manually maintained against the current VMMS implementation and specs. `_style.iuml` provides a shared black, white, and WeLinc gold style.
- The logical and physical ERDs are generated from `welinc-backend-vmms/prisma/schema.prisma`. The generator fails if a model has not been assigned to an area. Logical figures show keys, foreign keys, and selected attributes; physical figures include every scalar column and database type.
- PNG exports are generated from the editable sources for review and reports. Source files remain authoritative. Update the source first, regenerate affected exports, and review the diagrams against the docs/specs and implementation.
- VMMS data ownership and service boundaries are sourced from `system-overview.md`, the Prisma schema, `docs/integration/hosting.md`, and the linked VMMS/BMS/VRMS specs. Integration diagrams show the agreed data flow and ownership; operational enablement and acceptance status are tracked in the integration checklist. The BMS schedule feed is a documented read-only contract; diagrams mark the consumer rollout as separately tracked.
- Connector labels are visible on the diagram canvas. Flow labels identify the exchanged data, decision, or trust boundary rather than hiding the detail in a tooltip.
- Draw.io exports use a shared visual system: navy title bands, WeLinc gold accents, teal integration flows, domain-colored lanes, differentiated system and data-store shapes, and a key on each page. Keep this hierarchy when adding nodes so detail remains easy to scan.
- A.2.1 is the VMMS documentation set's cross-suite view: it shows the workspace repository ownership map and the Portal/Auth/Gateway, VMMS, VRMS, BMS, and shared VRMS/VMMS mobile runtime links. Other diagrams intentionally zoom into an individual process or deployment concern.

## Regenerate

From the workspace root:

```powershell
node docs/context/vmms/diagrams/generate-erd.mjs
node docs/context/vmms/diagrams/generate-drawio.mjs
```

`generate-drawio.mjs` can also rebuild only one source by filename, for example `node docs/context/vmms/diagrams/generate-drawio.mjs 1.1-system-architecture.drawio`.

Render PlantUML sources from the diagram folder:

```powershell
docker run --rm -v "${PWD}/docs/context/vmms/diagrams:/data" -w /data plantuml/plantuml -tpng -scale 1.5 *.puml
```

Render a Draw.io file with the Docker-based exporter from the workspace root.
Keep the output folder outside the input folder and pass one source file at a
time so large pages can use a lower scale:

```powershell
docker run --rm -v "${PWD}/docs/context/vmms/diagrams:/data" -v "${PWD}/docs/context/vmms:/out" rlespinasse/drawio-export --format png --output /out/diagrams-rendered --output-mode absolute --scale 1 --remove-page-suffix /data/4.3.3-vmms-operational-flow.drawio
Copy-Item docs/context/vmms/diagrams-rendered/*.png docs/context/vmms/diagrams -Force
Remove-Item docs/context/vmms/diagrams-rendered -Recurse
```

The Draw.io CLI path varies by operating system. Re-run both generators after schema or source changes as applicable. Generated ERD PlantUML files should not be hand-edited; change the schema or generator area mapping and regenerate.

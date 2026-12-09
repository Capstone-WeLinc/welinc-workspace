# VRMS paper diagrams

One file per diagram, named by its paper section. Each has its source plus a PNG export (export an SVG from the source when you need one). Facts come from the code (see `docs/_private/vrms/diagram-facts.md`); black on white with WeLinc gold as the only accent.

| Section | Diagram | Source |
|---|---|---|
| 4.2.1 | System context | `4.2.1-context.drawio` |
| 4.3.1, 4.3.2 | BPMN as is and to be | `4.3.1-bpmn-as-is.drawio`, `4.3.2-bpmn-to-be.drawio` |
| 4.4.1 | Component | `4.4.1-component.puml` |
| 4.4.2 | Use case; five sequences (create and assign, work the repair, verify or return, VMMS referral, outbox); class in two figures (domain, services) | `4.4.2-*.puml` |
| 4.5.1 | ERD in five subject areas: repairs, knowledge base, AI, integrations, reports and lists | `4.5.1a-*.puml` to `4.5.1e-*.puml` (generated) |
| 4.5.2 | Physical schema, every column, in the same areas plus people, permissions and settings | `4.5.2a-*.puml` to `4.5.2f-*.puml` (generated) |
| 4.5.4 | DFD level 0 and 1 | `4.5.4-dfd-level-0.drawio`, `4.5.4-dfd-level-1.drawio` |
| 4.6.2 to 4.6.4 | Deployment, network and security, cloud | `4.6.*.drawio` |
| A.2.1 | Integration architecture (whole suite, processes P1 to P9) | `A.2.1-integration-architecture.drawio` |

To rebuild (you may run any of these from this folder):

```bash
node generate-erd.mjs                      # after a schema.prisma change: rewrites the 4.5.1 and 4.5.2 sources; fails if a new table has no area
docker run --rm -v "$PWD":/data -w /data plantuml/plantuml -tpng *.puml          # add -tsvg for an SVG
/Applications/draw.io.app/Contents/MacOS/draw.io -x -f png -s 2 -o 4.2.1-context.png 4.2.1-context.drawio
```

The `.drawio` files open in draw.io desktop for hand edits; `_style.iuml` holds the shared PlantUML look.

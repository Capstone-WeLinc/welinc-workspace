#!/usr/bin/env node
// Generate editable, detail-preserving Draw.io architecture and process diagrams.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const node = (id, label, x, y, kind = 'process', w = 220, h = 82) => ({ id, label, x, y, w, h, kind });
const edge = (from, to, label, opts = {}) => ({ from, to, label, ...opts });
const diagrams = [
  {
    file: '1.1-system-architecture.drawio', title: 'VMMS system architecture', width: 2800, height: 1580,
    lanes: [
      { label: 'Workspace and repository ownership (source organization)', x: 30, y: 155, w: 470, h: 1480 },
      { label: 'People and client applications', x: 500, y: 155, w: 560, h: 1480 },
      { label: 'Shared Portal, Gateway and Auth', x: 1060, y: 155, w: 470, h: 1480 },
      { label: 'VMMS services and owned data', x: 1530, y: 155, w: 700, h: 1480 },
      { label: 'VRMS and BMS peer systems', x: 2230, y: 155, w: 540, h: 1480 },
    ],
    notes: ['Runtime view: the workspace organizes source repositories; it is not a shared runtime or database. Each system owns its operational state. Cross-system exchange uses the gateway and documented API contracts; direct database reads across systems are not allowed.'],
    nodes: [
      node('workspace','welinc-workspace\nShared compose • setup scripts • gateway configuration • documentation\nCoordinates separate system repositories',55,200,'note',420,120),
      node('sharedRepos','SHARED SERVICE SOURCE\nwelinc-auth • welinc-web-portal\ninfra/gateway configuration',55,380,'external',420,135),
      node('vmmsRepos','VMMS GROUP REPOSITORIES\nwelinc-web-vmms\nwelinc-backend-vmms\nwelinc-backend-vmms-analytics-ai',55,610,'system',420,175),
      node('mobileRepo','SHARED FIELD APP REPOSITORY\nwelinc-mobile-vrms_vmms\nExpo • VRMS and VMMS workflows',55,875,'gateway',420,145),
      node('vrmsRepos','VRMS GROUP REPOSITORIES\nwelinc-backend-vrms • welinc-web-vrms\nVRMS mobile workflows use the shared app',55,1110,'external',420,145),
      node('bmsRepos','BMS GROUP REPOSITORIES\nBMS APIs / analytics • web • mobile clients',55,1345,'external',420,120),

      node('suiteAdmin','Suite Admin\nUses shared Portal to provision identity and per-system roles',555,230,'client',450,110),
      node('portal','welinc-web-portal\nShared SSO entry • port 8000',555,435,'client',450,115),
      node('web','welinc-web-vmms\nVMMS Admin and Operations client • port 8002',555,735,'client',450,120),
      node('mobile','welinc-mobile-vrms_vmms\nShared Expo app for Mechanic / Chief Mechanic\nVMMS-assigned work only',555,1115,'client',450,135),

      node('gateway','infra/gateway • Nginx\nShared API Gateway • port 3000\nRoutes /auth • /vmms • /vmms/analytics • /vrms • /bms',1085,610,'gateway',420,150),
      node('auth','welinc-auth\nShared identity • port 3001\nLogin / OTP / password reset • JWT / JWKS\nOne role assignment per system',1085,925,'external',420,170),
      node('authDb','Auth PostgreSQL\nShared identities and role records',1085,1230,'store',420,105),

      node('core','welinc-backend-vmms\nVMMS Core API • port 3010\nModular monolith: fleet • garages • schedules\nwork orders • maintenance logs • fuel • costing\nJWT / VMMS role guards • integrations • notifications • attachments',1570,590,'system',620,190),
      node('analytics','welinc-backend-vmms-analytics-ai\nSeparate VMMS Analytics API • port 3011\nReports • metrics • AI • reporting data mart',1570,900,'system',620,140),
      node('vmmsDb','VMMS PostgreSQL\nVMMS-owned operational source of truth',1570,1160,'store',300,110),
      node('blob','Private attachment storage\nCore API identity only • no public client URLs',1900,1160,'store',300,110),
      node('vmmsProviders','VMMS external providers\nBrevo email • Expo Push\nOptional Azure receipt extraction',1570,1400,'external',620,115),

      node('vrmsApi','welinc-backend-vrms\nVRMS API • port 3002\nVehicle and repair-ticket authority',2255,590,'external',490,145),
      node('vrmsDb','VRMS-owned database\nNo VMMS or BMS direct access',2255,845,'store',490,105),
      node('bmsApi','welinc-backend-bms\nBMS APIs and schedule-feed consumer\nbooking / dispatch / completion • ports 3020–3024',2255,1040,'external',490,150),
      node('bmsDb','BMS-owned operational and analytics data\nNo VMMS or VRMS direct access',2255,1300,'store',490,115),
    ],
    edges: [
      edge('suiteAdmin','portal',''),
      edge('portal','gateway',''),
      edge('web','gateway',''),
      edge('mobile','gateway',''),
      edge('gateway','auth','Auth / JWKS'),
      edge('gateway','core','', { bidirectional: true, exit: 'right', entry: 'left', exitY: 0.2, entryY: 0.15 }),
      edge('gateway','analytics','', { exit: 'right', exitY: 1, entry: 'left', entryY: 0.7, points: [{ x: 1545, y: 760 }, { x: 1545, y: 1000 }] }),
      edge('core','auth','', { exit: 'left', entry: 'right', exitY: 0.32, entryY: 0.5, points: [{ x: 1545, y: 700 }, { x: 1520, y: 700 }, { x: 1520, y: 1010 }], tone: '#8166B1' }),
      edge('core','vmmsDb','write', { exit: 'left', exitY: 0.68, entry: 'top', entryX: 0.5, points: [{ x: 1545, y: 820 }, { x: 1545, y: 1080 }, { x: 1880, y: 1080 }] }),
      edge('analytics','vmmsDb','read / refresh', { exit: 'bottom', entry: 'top' }),
      edge('core','blob','', { exit: 'right', exitY: 0.65, entry: 'right', entryY: 0.25, points: [{ x: 2210, y: 760 }, { x: 2210, y: 1060 }, { x: 2210, y: 1180 }] }),
      edge('core','vrmsApi','', { bidirectional: true }),
      edge('bmsApi','gateway','BMS read-only feed', { exit: 'left', entry: 'top', entryX: 0.5, points: [{ x: 2210, y: 1115 }, { x: 2210, y: 400 }, { x: 1295, y: 400 }], dashed: true, tone: '#278775' }),
      edge('core','vmmsProviders','', { exit: 'right', exitY: 0.8, entry: 'right', entryY: 0.5, points: [{ x: 2210, y: 870 }, { x: 2210, y: 1460 }] , dashed: true }),
      edge('vrmsApi','vrmsDb','VRMS-owned persistence'),
      edge('bmsApi','bmsDb','BMS-owned persistence'),
    ],
  },
  {
    file: '4.2.1-context.drawio', title: 'VMMS system context', width: 1900, height: 1060,
    notes: ['VMMS owns operational maintenance and fuel data. Cross-system data is exchanged through APIs; no system reads another system database.'],
    nodes: [
      node('ops','Admin / Operations\nFleet setup • schedules • fuel • reports',40,150,'actor',250,96),
      node('field','Mechanic / Chief Mechanic\nAssigned work • inspection • review',40,390,'actor',250,96),
      node('web','VMMS Web\nAdmin and Operations UI • port 8002',370,130,'client',260,96),
      node('mobile','Shared VRMS / VMMS Mobile\nVMMS-assigned work only • Expo',370,390,'client',260,96),
      node('portal','Shared Portal\nSSO entry • port 8000',370,650,'external',260,90),
      node('gateway','Suite API Gateway\nPublic entry • port 3000',730,280,'gateway',260,100),
      node('core','VMMS Core API • port 3010\nRoles / guards • fleet • maintenance • fuel\nnotifications • integrations • attachments',1100,230,'system',300,145),
      node('auth','welinc-auth • port 3001\nJWT / JWKS • system roles',740,40,'external',260,96),
      node('db','VMMS PostgreSQL\nOperational source of truth',1540,100,'store',270,96),
      node('blob','Private attachment storage\nCore API only • no public client URLs',1540,260,'store',270,96),
      node('analytics','VMMS Analytics / AI API • port 3011\nReporting data mart • reads core data',1100,500,'system',300,116),
      node('vrms','VRMS APIs\nVehicle data via documented API',1540,500,'external',270,96),
      node('bms','BMS schedule-feed consumer\nRead-only, versioned schedule snapshots',1540,690,'external',270,110),
      node('push','Email / push providers\nBrevo • Expo push',1100,740,'external',300,96),
    ],
    edges: [
      edge('ops','web','browser use'), edge('field','mobile','field use'), edge('portal','auth','shared sign-in / SSO'),
      edge('web','gateway','HTTPS /vmms'), edge('mobile','gateway','HTTPS /vmms'), edge('gateway','core','route to core API'),
      edge('core','auth','JWKS + VMMS role checks'),
      edge('core','db','Prisma reads / writes'), edge('core','blob','private file operations'),
      edge('analytics','db','read operational data / refresh mart'), edge('core','vrms','vehicle API calls'),
      edge('bms','gateway','BMS service token • scoped read'),
      edge('core','push','deliver notification'),
    ],
  },
  {
    file: '4.3.1-bpmn-as-is.drawio', title: 'VMMS maintenance scheduling current flow', width: 1900, height: 1580,
    lanes: [
      { label: 'Operations', x: 30, y: 100, w: 520, h: 1500 },
      { label: 'VMMS Core', x: 550, y: 100, w: 550, h: 1500 },
      { label: 'Mechanic', x: 1100, y: 100, w: 400, h: 1500 },
      { label: 'Chief Mechanic', x: 1500, y: 100, w: 370, h: 1500 },
    ],
    nodes: [
      node('start','Plan maintenance',75,150,'start',170,70),
      node('create','Create schedule\nvehicle • trigger • planned dates\nassignment • work details',65,270,'process',280,112),
      node('validate','Validate required fields,\nvehicle and schedule rules',650,270,'process',300,95),
      node('valid','Valid?',740,410,'decision',130,110),
      node('errors','Show validation errors;\ncorrect and resubmit',80,460,'process',250,84),
      node('save','Persist schedule and\nmaintain lifecycle state',650,570,'store',300,100),
      node('assign','Assignment available\nto assigned Mechanic',1170,570,'process',270,90),
      node('execute','Start work; record service reading\nas work evidence, not a master update;\ncomplete each checklist item',1160,710,'process',290,120),
      node('submit','Submit completed work\nfor Chief review',1190,870,'process',240,82),
      node('inspect','Inspect work, evidence\nand parts; record findings',1540,870,'process',290,100),
      node('result','Inspection result?',1610,1010,'decision',140,110),
      node('pass','Pass\napprove work',1510,1160,'process',180,78),
      node('failed','Failed or Not Checked\nremarks required',1710,1160,'process',190,90),
      node('returned','Return to assigned Mechanic\nreset only triggered items;\npreserve review history',1130,1160,'process',300,104),
      node('history','Append work / inspection\naudit and update status',680,850,'store',310,92),
      node('extension','Assigned Mechanic requests extension\nreason only; no proposed due date',1140,1320,'process',320,96),
      node('extensionReview','Operations reviews request\nand chooses due date if approved',70,1320,'process',330,96),
      node('extensionDecision','Approve?',430,1320,'decision',110,96),
      node('extensionApproved','Update schedule due date\nand append decision audit',650,1320,'store',330,96),
      node('extensionRejected','Reject request; retain current\ndue date and schedule state',650,1450,'process',330,86),
      node('extensionCancel','Assigned creator may cancel own pending request\nstatus CANCELLED; audit appended;\nno due-date or schedule-status change',1140,1450,'process',320,112),
    ],
    edges: [
      edge('start','create','define need'), edge('create','validate','submit'), edge('validate','valid','evaluate'),
      edge('valid','errors','No • correct', { exit: 'left', entry: 'right' }), edge('errors','create','retry', { exit: 'top', entry: 'left' }),
      edge('valid','save','Yes', { exit: 'bottom', entry: 'top' }), edge('save','assign','publish assignment'),
      edge('assign','execute','assigned work'), edge('execute','submit','all items addressed'),
      edge('submit','inspect','review request'), edge('inspect','result','record finding'),
      edge('result','pass','Pass', { exit: 'left', entry: 'top' }), edge('result','failed','Failed / Not Checked', { exit: 'right', entry: 'top' }),
      edge('failed','returned','return with remarks', { exit: 'left', entry: 'right' }), edge('returned','execute','correct and resubmit', { exit: 'top', entry: 'bottom' }),
      edge('pass','history','persist approval'), edge('returned','history','append review outcome'),
      edge('execute','extension','request while work is pending'), edge('extension','extensionReview','reason submitted'),
      edge('extensionReview','extensionDecision','review'), edge('extensionDecision','extensionApproved','Yes', { exit: 'right', entry: 'left' }),
      edge('extensionDecision','extensionRejected','No', { exit: 'bottom', entry: 'top' }),
      edge('extension','extensionCancel','cancel own pending request', { exit: 'bottom', entry: 'top' }),
    ],
  },
  {
    file: '4.3.2-bpmn-to-be.drawio', title: 'VMMS schedule feed and BMS review flow', width: 2100, height: 1250,
    lanes: [
      { label: 'VMMS — schedule authority', x: 30, y: 100, w: 760, h: 1030 },
      { label: 'Gateway / service authentication', x: 790, y: 100, w: 440, h: 1030 },
      { label: 'BMS — consumer behavior (planned integration)', x: 1230, y: 100, w: 830, h: 1030 },
    ],
    notes: ['The VMMS feed contract is specified. BMS consumer enablement and acceptance remain tracked separately; no BMS confirmation gates or rolls back VMMS writes.'],
    nodes: [
      node('change','Operations creates or changes\na VMMS maintenance schedule',100,170,'process',300,96),
      node('persist','Commit schedule in VMMS\nsource-of-truth database',470,170,'store',280,96),
      node('version','Increment per-schedule version\nfor feed-relevant changes',470,340,'process',280,92),
      node('endpoint','GET /integrations/bms/\nmaintenance-schedules\nlimit 1–100 • ID cursor',870,180,'gateway',300,120),
      node('auth','Validate service JWT\naudience VMMS • clientId bms\nscope maintenance.schedule.read',870,380,'process',300,112),
      node('page','Return stable ID-ordered page\nnextCursor • schedule version\nvehicle UUID / plate • dates / status',870,590,'process',300,122),
      node('resolve','Resolve active schedule vehicle\nby case-insensitive plate',500,590,'process',280,92),
      node('bad','Unresolved / ambiguous active\nvehicle: 503, no partial page',500,760,'process',280,88),
      node('poll','Poll pages; repeat reads to catch\nconcurrent changes; ignore older\nversions and duplicate snapshots',1280,180,'process',330,118),
      node('terminal','Inactive / deleted snapshot?\nCanceled, completed or deleted',1280,390,'decision',220,120),
      node('release','Release corresponding local\nBMS dispatch block on newer version',1640,400,'process',330,92),
      node('active','New / active schedule',1280,600,'decision',220,110),
      node('provisional','Immediately create local provisional\ndispatch block before availability\nPending BMS review',1630,590,'process',340,112),
      node('review','BMS review outcome',1640,780,'decision',220,112),
      node('confirm','Confirm: promote local block;\nhandle affected bookings, Job Orders\nand notifications',1640,970,'process',340,110),
      node('reject','Reject: keep issue in BMS;\nprovisional block remains until a\nnewer VMMS inactive version',1260,970,'process',340,110),
    ],
    edges: [
      edge('change','persist','commit'), edge('persist','version','change feed version'), edge('version','endpoint','snapshot source'),
      edge('poll','endpoint','request page'), edge('endpoint','auth','service request'), edge('auth','page','authorized'), edge('page','resolve','vehicle lookup'),
      edge('resolve','bad','failure'), edge('resolve','page','resolved vehicle'), edge('page','poll','paged response'),
      edge('poll','terminal','apply version'), edge('terminal','release','Yes • release'),
      edge('terminal','active','No • still active', { exit: 'bottom', entry: 'top' }),
      edge('active','provisional','new active schedule'), edge('provisional','review','BMS decides'),
      edge('review','confirm','confirm'), edge('review','reject','reject', { exit: 'left', entry: 'top' }),
      edge('reject','poll','await newer feed state', { exit: 'top', entry: 'right' }),
    ],
  },
  {
    file: '4.5.4-dfd-level-0.drawio', title: 'VMMS data-flow diagram level 0', width: 1800, height: 1050,
    notes: ['Level 0: external actors and systems, VMMS boundary, and principal information exchanged.'],
    nodes: [
      node('ops','Operations\nSchedules • fleet • fuel • reports',50,160,'actor',260,100),
      node('field','Mechanic / Chief Mechanic\nWork • inspection • parts review',50,390,'actor',260,100),
      node('vmms','VMMS',650,280,'system',390,200),
      node('auth','welinc-auth\nIdentity • JWT • VMMS roles',1320,70,'external',300,100),
      node('vrms','VRMS APIs\nVehicle integration',1320,250,'external',300,100),
      node('bms','BMS consumer\nVersioned maintenance feed',1320,440,'external',300,100),
      node('mail','Email / push delivery',1320,640,'external',300,90),
      node('analytics','VMMS Analytics API\nReporting / data mart',650,690,'system',390,110),
      node('db','VMMS PostgreSQL\nVMMS-owned operational data',650,880,'store',390,100),
    ],
    edges: [
      edge('ops','vmms','schedule, fleet and fuel commands • reports'), edge('field','vmms','assigned work, checklist, evidence and review'),
      edge('vmms','auth','JWT keys and role validation'), edge('vmms','vrms','vehicle API requests / responses'),
      edge('vmms','bms','contract: read-only schedule snapshots • cursor + version'),
      edge('vmms','mail','notification events'), edge('vmms','db','operational reads and writes'),
      edge('analytics','db','read / refresh reporting mart'), edge('ops','analytics','report and analytics queries'),
    ],
  },
  {
    file: '4.5.4-dfd-level-1.drawio', title: 'VMMS data-flow diagram level 1', width: 2300, height: 1500,
    lanes: [
      { label: 'Clients and external systems', x: 30, y: 110, w: 390, h: 1260 },
      { label: 'VMMS API boundary and business processes', x: 420, y: 110, w: 1120, h: 1260 },
      { label: 'VMMS-owned stores and delivery services', x: 1540, y: 110, w: 720, h: 1260 },
    ],
    nodes: [
      node('clients','Web / shared mobile clients\nHTTPS through suite gateway',75,180,'client',300,100),
      node('bms','BMS service client\nScoped service token',75,390,'external',300,94),
      node('vrms','VRMS API',75,590,'external',300,80),
      node('auth','welinc-auth JWKS\nIdentity and system role source',75,790,'external',300,96),
      node('gateway','Suite gateway\nRoute, TLS, request forwarding',500,180,'gateway',300,96),
      node('guard','VMMS API guards\nJWT • VMMS role • permission checks',890,180,'process',330,96),
      node('fleet','Fleet / garage / configuration\nvalidate and persist owned records',500,370,'process',330,110),
      node('maintenance','Maintenance workflow\nschedule • assignment • work\ninspection • extension • history',890,370,'process',330,118),
      node('fuel','Fuel workflow\ntransaction • receipt • anomaly\nreview • costing',500,600,'process',330,118),
      node('integration','Integration services\nVRMS vehicle calls • BMS feed\nversion / cursor / snapshot mapping',890,610,'process',330,120),
      node('notify','Inbox and delivery\npreferences • event • email / push',500,850,'process',330,116),
      node('attach','Attachment service\nprivate upload / download\nsigned access through core API',890,870,'process',330,112),
      node('db','VMMS PostgreSQL\noperational tables • audit history',1610,230,'store',300,100),
      node('blob','Private vmms-attachments\ncore identity only',1610,440,'store',300,92),
      node('delivery','Brevo / Expo push',1610,660,'external',300,82),
      node('analytics','VMMS Analytics API\nseparate service • reporting mart',1610,880,'system',300,100),
      node('scan','Document Intelligence\noptional fuel receipt scan',1610,1090,'external',300,92),
      node('manual','Manual receipt entry\nwhen scan is disabled or fails',500,1090,'process',330,92),
    ],
    edges: [
      edge('clients','gateway','HTTPS requests / responses'), edge('bms','gateway','scoped feed request'), edge('gateway','guard','forward authenticated request'),
      edge('auth','guard','JWT signing keys / role identity'), edge('guard','fleet','authorized commands / queries'),
      edge('guard','maintenance','authorized commands / queries'), edge('guard','fuel','authorized commands / queries'),
      edge('guard','integration','authorized integration endpoint'), edge('fleet','db','fleet data'), edge('maintenance','db','schedules • work • audit'),
      edge('fuel','db','fuel • review • cost data'), edge('integration','db','read schedule snapshot / vehicle data'),
      edge('integration','vrms','vehicle API; no VRMS DB access'), edge('integration','bms','versioned read-only snapshot response'),
      edge('guard','notify','preference / inbox operations'), edge('maintenance','notify','workflow events'), edge('fuel','notify','fuel alerts / decisions'),
      edge('notify','db','inbox • preferences • delivery state'), edge('notify','delivery','email / push request'),
      edge('maintenance','attach','work evidence metadata'), edge('fuel','attach','receipt metadata'), edge('attach','blob','private object read / write'),
      edge('fuel','scan','optional receipt extraction'), edge('scan','manual','fallback on disabled / failed scan'),
      edge('analytics','db','read VMMS operational data; build mart'),
    ],
  },
  {
    file: '4.6.2-deployment.drawio', title: 'VMMS deployment view', width: 2100, height: 1210,
    lanes: [
      { label: 'Public clients and suite entry', x: 30, y: 110, w: 510, h: 970 },
      { label: 'Azure staging — VMMS services (internal apps)', x: 540, y: 110, w: 980, h: 970 },
      { label: 'Managed platform services', x: 1520, y: 110, w: 550, h: 970 },
    ],
    notes: ['Staging topology documented in hosting.md (status dated 2026-11-22). Only the suite gateway is public; VMMS backend services are internal.'],
    nodes: [
      node('browser','Browser\nAdmin / Operations',70,180,'actor',210,86),
      node('mobile','Shared mobile app\nMechanic / Chief',300,180,'actor',210,86),
      node('portal','Shared portal\nStatic Web App • SSO',70,410,'client',240,94),
      node('gateway','Suite gateway\npublic staging-api.welinc.app\n/vmms/* → backend',300,640,'gateway',250,120),
      node('web','VMMS Web\nStatic Web Apps\nstaging-vmms.welinc.app',670,180,'client',280,112),
      node('core','vmms-backend\nContainer App (internal)\n3010 • /vmms/health',1010,180,'system',300,112),
      node('analytics','vmms-analytics\nContainer App (internal)\n3011 • /vmms/analytics/health',1010,410,'system',300,112),
      node('migrate','Migration jobs\nvmms-migrate → vmms-analytics-migrate\nbackend schema before analytics triggers',670,710,'process',320,120),
      node('auth','welinc-auth\nshared service • JWT / roles',670,930,'external',300,90),
      node('db','PostgreSQL 16 server\nDatabase: vmms\napp identity: rows; owner: migrations',1570,180,'store',380,112),
      node('blob','Private Blob container\nvmms-attachments\nbackend identity only',1570,390,'store',380,112),
      node('docai','Azure AI Document Intelligence\noptional receipt extraction',1570,610,'external',380,96),
      node('monitor','Container health / logs\nCore and analytics health routes',1570,820,'external',380,96),
    ],
    edges: [
      edge('browser','web','HTTPS'), edge('mobile','gateway','HTTPS API'), edge('portal','gateway','SSO navigation / suite route'),
      edge('web','gateway','API requests'), edge('gateway','core','internal route • port 443'), edge('gateway','analytics','analytics route • port 443'),
      edge('core','auth','JWT / JWKS / role checks'), edge('core','db','DATABASE_URL • app login'), edge('analytics','db','DATABASE_URL • analytics reads'),
      edge('migrate','db','owner login • migrations'), edge('core','blob','managed identity • private files'),
      edge('core','docai','managed identity • optional receipt scan'), edge('core','monitor','health and service logs'),
      edge('analytics','monitor','health and service logs'),
    ],
  },
  {
    file: '4.6.3-network-security.drawio', title: 'VMMS network and security view', width: 2100, height: 1200,
    lanes: [
      { label: 'Public / user devices', x: 30, y: 110, w: 440, h: 960 },
      { label: 'Public edge and identity', x: 470, y: 110, w: 490, h: 960 },
      { label: 'Private VMMS application network', x: 960, y: 110, w: 630, h: 960 },
      { label: 'Private managed services / API peers', x: 1590, y: 110, w: 480, h: 960 },
    ],
    nodes: [
      node('user','Browser / mobile device\nUser credentials stay with auth',70,220,'actor',300,92),
      node('web','VMMS Web static app\nBrowser UI • no embedded secrets',70,490,'client',300,96),
      node('edge','Public suite gateway\nTLS termination • route allow-list\n/vmms/*',540,270,'gateway',340,120),
      node('auth','welinc-auth\nJWT issuer / JWKS\nVMMS role source',540,560,'external',340,104),
      node('core','VMMS Core API\nInternal ingress • port 3010\nJWT + VMMS role / permission guard',1080,210,'system',390,126),
      node('analytics','Analytics API\nInternal ingress • port 3011\nseparate service boundary',1080,490,'system',390,108),
      node('db','VMMS PostgreSQL\nprivate database endpoint\napp / migration identities',1660,190,'store',340,112),
      node('blob','Private Blob\ncontainer vmms-attachments\nmanaged identity only',1660,390,'store',340,112),
      node('docai','Document Intelligence\noptional; managed identity\nmanual entry remains available',1660,610,'external',340,112),
      node('vrms','VRMS API\nscoped service-to-service API',1660,820,'external',340,92),
      node('bms','BMS API client\nservice JWT scope: maintenance.schedule.read',1080,800,'external',390,100),
      node('privacy','Trust boundaries\n• no direct DB access from clients or peer systems\n• no public attachment URLs\n• secrets stay server-side',540,820,'note',400,130),
    ],
    edges: [
      edge('user','web','HTTPS • static content'), edge('user','edge','HTTPS • API calls'), edge('web','edge','HTTPS • API calls'),
      edge('edge','core','TLS / internal route'), edge('edge','analytics','TLS / internal route'), edge('core','auth','JWKS / issuer validation'),
      edge('core','db','private TLS • least-privilege app login'), edge('analytics','db','private TLS • reporting reads'),
      edge('core','blob','managed identity • private object access'), edge('core','docai','managed identity • optional outbound call'),
      edge('core','vrms','authenticated API • no cross-DB access'), edge('bms','edge','service JWT • scoped feed request'),
      edge('core','bms','contract: read-only schedule snapshots • cursor + version'),
    ],
  },
  {
    file: '4.6.4-cloud.drawio', title: 'VMMS cloud deployment view', width: 2200, height: 1300,
    lanes: [
      { label: 'Client-facing applications', x: 30, y: 110, w: 450, h: 1060 },
      { label: 'Azure public edge', x: 480, y: 110, w: 420, h: 1060 },
      { label: 'Azure Container Apps environment — internal VMMS services', x: 900, y: 110, w: 690, h: 1060 },
      { label: 'Azure managed dependencies', x: 1590, y: 110, w: 580, h: 1060 },
    ],
    notes: ['Staging uses Static Web Apps for web clients and internal Container Apps for VMMS backends. Actual service enablement and monitoring are environment configuration, not browser-visible features.'],
    nodes: [
      node('devices','Browser • shared mobile app',70,200,'actor',310,82),
      node('static','Azure Static Web Apps\nVMMS Web • port 8002 locally\nVITE_API_BASE_URL → suite gateway',70,420,'client',330,118),
      node('portal','Shared Portal Static Web App\nSSO entry • port 8000 locally',70,700,'client',330,100),
      node('gateway','Suite gateway\npublic staging-api.welinc.app\nTLS • /vmms routing',530,340,'gateway',320,120),
      node('core','vmms-backend Container App\ninternal app • port 3010\nhealth: /vmms/health • max 2 copies',980,200,'system',370,128),
      node('analytics','vmms-analytics Container App\ninternal app • port 3011\nhealth: /vmms/analytics/health • max 1',980,470,'system',370,128),
      node('coremig','vmms-migrate job\nPrisma schema migrations',980,760,'process',370,96),
      node('anamig','vmms-analytics-migrate job\nanalytics / vector / trigger migrations',980,960,'process',370,104),
      node('postgres','PostgreSQL 16\nshared server • isolated vmms database\nvmms_app / vmms_owner',1660,200,'store',430,120),
      node('blob','Azure Blob Storage\nprivate vmms-attachments container\nbackend managed identity',1660,450,'store',430,120),
      node('ai','Azure AI Document Intelligence\nreceipt model • optional scan',1660,700,'external',430,100),
      node('auth','welinc-auth\nshared service • issuer / JWKS / roles',530,850,'external',320,104),
      node('mart','DuckDB reporting mart\nanalytics process local /tmp\nrebuilt from PostgreSQL after restart',1660,960,'store',430,112),
    ],
    edges: [
      edge('devices','static','HTTPS • browser'), edge('devices','gateway','HTTPS • mobile API'), edge('portal','gateway','SSO navigation'),
      edge('static','gateway','HTTPS API calls'), edge('gateway','core','TLS internal app address • 443'),
      edge('gateway','analytics','TLS internal app address • 443'), edge('core','auth','JWT / JWKS / roles'),
      edge('core','postgres','VMMS operational reads / writes'), edge('analytics','postgres','refresh operational data'),
      edge('coremig','postgres','owner login • schema first'), edge('anamig','postgres','owner login • after core migration'),
      edge('core','blob','managed identity • private file access'), edge('core','ai','managed identity • optional receipt scan'),
      edge('analytics','mart','rebuild reporting mart from PostgreSQL'),
    ],
  },
  {
    file: 'A.2.1-integration-architecture.drawio', title: 'VMMS workspace and suite integration map', width: 2700, height: 1700,
    lanes: [
      { label: 'Workspace source and ownership map', x: 30, y: 110, w: 590, h: 1510 },
      { label: 'Shared suite services', x: 620, y: 110, w: 500, h: 1510 },
      { label: 'VMMS applications, services and data', x: 1120, y: 110, w: 750, h: 1510 },
      { label: 'VRMS and BMS peer systems', x: 1870, y: 110, w: 800, h: 1510 },
    ],
    notes: ['This is the suite context included in the VMMS architecture set. The workspace groups independent repositories; at runtime, the three systems remain separate services and databases connected through the shared gateway and APIs.'],
    nodes: [
      node('workspace','welinc-workspace\nSetup scripts • shared compose • docs • gateway config\nSystem repositories are separate Git repositories',65,145,'note',520,110),
      node('sharedRepos','SHARED REPOSITORIES\nwelinc-auth\nwelinc-web-portal\ninfra/gateway/ (workspace root)',65,315,'client',520,150),
      node('vmmsRepos','VMMS GROUP REPOSITORIES\nwelinc-backend-vmms\nwelinc-backend-vmms-analytics-ai\nwelinc-web-vmms',65,525,'system',520,150),
      node('mobileRepo','SHARED FIELD APP REPOSITORY\nwelinc-mobile-vrms_vmms\nExpo • VRMS and VMMS workflows',65,735,'gateway',520,125),
      node('vrmsRepos','VRMS GROUP REPOSITORIES\nwelinc-backend-vrms • welinc-web-vrms\nVRMS mobile flows in shared field app',65,925,'external',520,120),
      node('bmsRepos','BMS GROUP REPOSITORIES\nwelinc-backend-bms • welinc-backend-bms-analytics-ai\nwelinc-web-bms • welinc-mobile-bms',65,1115,'external',520,140),
      node('repoBoundary','OWNERSHIP\nEach system keeps its own code, deployment and database.\nShared contracts are coordinated across groups.',65,1340,'note',520,110),

      node('portal','welinc-web-portal\nShared Portal • port 8000\nSign in and choose a system',660,155,'client',420,110),
      node('gateway','infra/gateway/ • Nginx\nShared API Gateway • port 3000\nHTTPS routes: /auth • /vrms • /vmms • /bms',660,465,'gateway',1980,125),
      node('auth','welinc-auth\nShared identity • port 3001\nLogin / OTP / password reset\nJWT includes a role per system',660,665,'external',420,140),
      node('authDb','Auth PostgreSQL\nShared identity and role records',660,910,'store',420,95),

      node('vmmsWeb','welinc-web-vmms\nVMMS Web • port 8002\nAdmin and Operations',1170,155,'client',320,105),
      node('mobile','welinc-mobile-vrms_vmms\nShared VRMS / VMMS Mobile • Expo\nVMMS-assigned field workflows',1510,155,'client',320,115),
      node('core','welinc-backend-vmms\nVMMS Core API • port 3010\nSchedules • work • fuel • integrations',1170,665,'system',320,135),
      node('analytics','welinc-backend-vmms-analytics-ai\nVMMS Analytics API • port 3011\nReports / AI • separate service',1510,665,'system',320,135),
      node('vmmsDb','VMMS PostgreSQL\nVMMS-owned operational source of truth',1170,910,'store',320,105),
      node('blob','Private Blob container\nvmms-attachments • Core API identity',1510,1050,'store',320,105),
      node('vmmsExternal','VMMS external services\nBrevo email • Expo Push\nOptional Azure receipt extraction',1510,1340,'external',320,110),
      node('vmmsBoundary','VMMS owns schedules, work orders, fuel records\nand its operational database. Analytics reads VMMS\nrecords; clients never access private files directly.',1170,1480,'note',660,110),

      node('vrmsApi','welinc-backend-vrms\nVRMS API • port 3002\nRepair-ticket authority',1930,665,'external',310,130),
      node('vrmsWeb','welinc-web-vrms\nVRMS Web • port 8001',1930,155,'client',310,100),
      node('vrmsDb','VRMS-owned database\nNo VMMS or BMS direct access',1930,910,'store',310,100),
      node('bmsApi','welinc-backend-bms\nBMS gateway • booking / dispatch / completion / analytics projection\nports 3020–3024',2310,665,'external',320,140),
      node('bmsAnalytics','welinc-backend-bms-analytics-ai\nBMS Analytics • port 3025',2310,1100,'external',320,105),
      node('bmsDb','BMS-owned databases\nBooking • dispatch • completion • analytics',2310,910,'store',320,105),
      node('bmsWeb','welinc-web-bms • port 8003\nBMS booking web app',2290,155,'client',320,95),
      node('bmsMobile','welinc-mobile-bms\nDriver / helper mobile app',2290,300,'client',320,95),
      node('peerBoundary','PEER SYSTEM BOUNDARY\nVRMS and BMS expose APIs.\nEach system owns its database; no cross-system reads.',1930,1240,'note',700,100),
      node('processMap','P1  Sign-in and app requests — Portal / Auth / Gateway\nP2  People and per-system permissions — shared Auth\nP3  Fleet master data and availability — VMMS ↔ VRMS / BMS APIs\nP4  Repair referrals, status and history — VMMS ↔ VRMS APIs\nP5  Vehicle registration and retirement — VMMS ↔ VRMS APIs\nP6  Repair dates, Job Orders and expedite — VRMS ↔ BMS APIs\nP7  BMS fleet reads and availability events\nP8  Versioned VMMS maintenance schedule feed — BMS consumer\nP9  Trip odometer and defect handoffs — BMS ↔ VMMS\nSee suite integration checklist for current partner enablement and acceptance.',1930,1370,'note',700,300),
    ],
    edges: [
      edge('portal','gateway','P1 sign-in', { exit: 'bottom', entry: 'top', entryX: 0.106 }),
      edge('vmmsWeb','gateway','P1 /vmms', { exit: 'bottom', entry: 'top', entryX: 0.338 }),
      edge('mobile','gateway','P1 /vmms', { exit: 'bottom', entry: 'top', entryX: 0.51 }),
      edge('vrmsWeb','gateway','P1 /vrms', { exit: 'bottom', entry: 'top', entryX: 0.72 }),
      edge('bmsWeb','gateway','P1 /bms', { exit: 'bottom', entry: 'top', entryX: 0.904 }),
      edge('bmsMobile','gateway','P1 /bms', { exit: 'bottom', entry: 'top', entryX: 0.904 }),
      edge('gateway','auth','/auth', { exit: 'bottom', entry: 'top', exitX: 0.106 }),
      edge('gateway','core','/vmms', { exit: 'bottom', entry: 'top', exitX: 0.338, bidirectional: true }),
      edge('gateway','analytics','/vmms/analytics', { exit: 'bottom', entry: 'top', exitX: 0.51 }),
      edge('gateway','vrmsApi','/vrms', { exit: 'bottom', entry: 'top', exitX: 0.72, bidirectional: true }),
      edge('gateway','bmsApi','/bms', { exit: 'bottom', entry: 'top', exitX: 0.904, bidirectional: true }),
      edge('core','vmmsDb','operational DB'),
      edge('analytics','vmmsDb','analytics reads', { exit: 'right', exitY: 0.5, entry: 'bottom', entryX: 0.5, points: [{ x: 1850, y: 1020 }, { x: 1850, y: 1165 }, { x: 1330, y: 1165 }] }),
      edge('auth','authDb','accounts / roles'),
      edge('core','blob','private files', { exit: 'right', exitY: 0.65, entry: 'top', entryX: 0.5, points: [{ x: 1500, y: 900 }, { x: 1670, y: 900 }] }),
      edge('core','vmmsExternal','email / push / receipt', { exit: 'right', exitY: 0.7, entry: 'top', entryX: 0.5, dashed: true, points: [{ x: 1500, y: 1310 }, { x: 1670, y: 1310 }] }),
      edge('bmsApi','bmsDb','owned operational data'), edge('bmsAnalytics','bmsDb','analytics reads'),
      edge('vrmsApi','vrmsDb','repair records'),
    ],
  },
];

const esc = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\r?\n/g,'&lt;br&gt;');
const styleFor = (kind) => {
  const styles = {
    process: 'rounded=1;arcSize=18;fillColor=#FFFFFF;gradientColor=#F1F6FA;strokeColor=#8BA6B8;strokeWidth=1.5;shadow=1;fontColor=#183247;',
    system: 'rounded=1;arcSize=18;fillColor=#173B57;gradientColor=#28627C;strokeColor=#0E2A40;strokeWidth=2;shadow=1;fontColor=#FFFFFF;fontStyle=1;',
    client: 'rounded=1;arcSize=18;fillColor=#DCEEFF;gradientColor=#F5FAFF;strokeColor=#4284B5;strokeWidth=1.5;shadow=1;fontColor=#173B57;',
    external: 'rounded=1;arcSize=18;fillColor=#F0EAFE;gradientColor=#FBF9FF;strokeColor=#8A70B2;dashed=1;strokeWidth=1.5;fontColor=#40345A;',
    actor: 'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;fillColor=#EAF2F7;strokeColor=#4D718A;strokeWidth=1.5;fontColor=#183247;',
    gateway: 'rounded=1;arcSize=18;fillColor=#0F7777;gradientColor=#20A3A0;strokeColor=#086466;strokeWidth=2;shadow=1;fontColor=#FFFFFF;fontStyle=1;',
    store: 'shape=cylinder;boundedLbl=1;backgroundOutline=1;fillColor=#DDF4E8;gradientColor=#F4FCF7;strokeColor=#3E9A70;strokeWidth=1.5;shadow=1;fontColor=#174B38;',
    decision: 'rhombus;fillColor=#FFE5AF;gradientColor=#FFF6DC;strokeColor=#D99115;strokeWidth=2;shadow=1;fontColor=#6D4300;fontStyle=1;',
    start: 'ellipse;fillColor=#BDEBD5;gradientColor=#E9FFF5;strokeColor=#25956B;strokeWidth=2;shadow=1;fontColor=#124D39;fontStyle=1;',
    note: 'shape=note;size=18;fillColor=#FFF3C4;strokeColor=#E0AD36;fontColor=#644B15;',
  };
  return `${styles[kind] ?? styles.process}whiteSpace=wrap;html=1;fontSize=13;spacing=8;align=center;verticalAlign=middle;`;
};
const anchorPoint = (value, axis) => ({ left: axis === 'x' ? 0 : 0.5, right: axis === 'x' ? 1 : 0.5, top: axis === 'y' ? 0 : 0.5, bottom: axis === 'y' ? 1 : 0.5, center: 0.5 }[value]);
const makeEdgeStyle = (e, byId) => {
  const a = byId.get(e.from), b = byId.get(e.to);
  const dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2);
  const exit = e.exit ?? (Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'bottom' : 'top'));
  const entry = e.entry ?? ({ right: 'left', left: 'right', top: 'bottom', bottom: 'top' }[exit]);
  const x1 = e.exitX ?? anchorPoint(exit, 'x'), y1 = e.exitY ?? anchorPoint(exit, 'y'), x2 = e.entryX ?? anchorPoint(entry, 'x'), y2 = e.entryY ?? anchorPoint(entry, 'y');
  const text = `${e.label} ${e.kind ?? ''}`.toLowerCase();
  const tone = e.tone ?? (/reject|fail|invalid|error|503|no \u2022|not checked/.test(text) ? '#D05A56' : /jwt|auth|scope|role|permission|security/.test(text) ? '#8166B1' : /read|write|database|persist|data|version|feed|sync/.test(text) ? '#278775' : '#377EAA');
  const dashed = e.dashed ?? /read-only|feed|poll|async|notification|email|push|sync/.test(text);
  return `edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;${e.bidirectional ? 'startArrow=block;startFill=1;' : ''}endArrow=block;endFill=1;exitX=${x1};exitY=${y1};entryX=${x2};entryY=${y2};exitPerimeter=1;entryPerimeter=1;strokeColor=${tone};strokeWidth=2;${dashed ? 'dashed=1;dashPattern=6 4;' : ''}fontColor=#243B53;fontSize=11;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#D9E3EC;spacing=4;`;
};

const contentOffset = 140;
const pagePadding = 230;
const legend = [
  ['PERSON / CLIENT', '#DCEEFF', '#4284B5'],
  ['VMMS SERVICE', '#173B57', '#0E2A40'],
  ['PEER / EXTERNAL', '#F0EAFE', '#8A70B2'],
  ['DATA STORE', '#DDF4E8', '#3E9A70'],
  ['DECISION', '#FFE5AF', '#D99115'],
];
const requested = process.argv[2];
const selectedDiagrams = requested ? diagrams.filter(d => d.file === requested || d.file.replace(/\.drawio$/, '') === requested) : diagrams;
if (requested && selectedDiagrams.length === 0) throw new Error(`Unknown diagram selection: ${requested}`);
for (const d of selectedDiagrams) {
  const cells = ['<mxCell id="0"/>','<mxCell id="1" parent="0"/>'];
  const pageHeight = d.height + pagePadding;
  cells.push(`<mxCell id="title-band" value="" style="rounded=0;fillColor=#102A43;strokeColor=#102A43;" vertex="1" parent="1"><mxGeometry x="0" y="0" width="${d.width}" height="72" as="geometry"/></mxCell>`);
  cells.push(`<mxCell id="title-accent" value="" style="rounded=0;fillColor=#E5B84B;strokeColor=#E5B84B;" vertex="1" parent="1"><mxGeometry x="0" y="68" width="${d.width}" height="5" as="geometry"/></mxCell>`);
  const section = d.file.replace(/\.drawio$/, '').split('-')[0].toUpperCase();
  cells.push(`<mxCell id="title-kicker" value="WE LINC  /  VMMS  /  ${esc(section)}" style="text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontColor=#A9D5E7;fontSize=10;fontStyle=1;spacing=0;" vertex="1" parent="1"><mxGeometry x="40" y="7" width="${d.width - 80}" height="18" as="geometry"/></mxCell>`);
  cells.push(`<mxCell id="title-text" value="${esc(d.title)}" style="text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontColor=#FFFFFF;fontSize=22;fontStyle=1;spacing=0;" vertex="1" parent="1"><mxGeometry x="40" y="27" width="${d.width - 80}" height="36" as="geometry"/></mxCell>`);
  (d.lanes ?? []).forEach((lane, i) => {
    const laneColors = [['#DCEEFF','#F8FBFF','#4284B5'],['#DDF4E8','#F7FCF9','#3E9A70'],['#F0EAFE','#FCFAFF','#8A70B2'],['#FFF0CF','#FFFCF3','#D99115']][i % 4];
    cells.push(`<mxCell id="lane${i}" value="${esc(lane.label)}" style="swimlane;html=1;startSize=38;horizontal=1;collapsible=0;fillColor=${laneColors[0]};swimlaneFillColor=${laneColors[1]};strokeColor=${laneColors[2]};strokeWidth=1.5;fontColor=#173B57;fontStyle=1;fontSize=14;" vertex="1" parent="1"><mxGeometry x="${lane.x}" y="${lane.y + contentOffset}" width="${lane.w}" height="${lane.h}" as="geometry"/></mxCell>`);
  });
  if (d.notes) d.notes.forEach((text, i) => cells.push(`<mxCell id="note${i}" value="${esc(text)}" style="shape=note;whiteSpace=wrap;html=1;size=16;fillColor=#FFF6D8;strokeColor=#E5B84B;strokeWidth=1.5;fontColor=#514522;fontSize=12;align=left;spacing=8;shadow=1;" vertex="1" parent="1"><mxGeometry x="40" y="82" width="${Math.min(d.width - 80, 1700)}" height="48" as="geometry"/></mxCell>`));
  const byId = new Map(d.nodes.map(n => [n.id, n]));
  d.edges.forEach((e, i) => {
    const from = e.from;
    const routePoints = e.points?.length ? `<Array as="points">${e.points.map(p => `<mxPoint x="${p.x}" y="${p.y + contentOffset}"/>`).join('')}</Array>` : '';
    cells.push(`<mxCell id="edge${i}" value="${esc(e.label)}" style="${makeEdgeStyle(e, byId)}" edge="1" parent="1" source="${esc(from)}" target="${esc(e.to)}"><mxGeometry relative="1" as="geometry">${routePoints}</mxGeometry></mxCell>`);
  });
  d.nodes.forEach(n => cells.push(`<mxCell id="${esc(n.id)}" value="${esc(n.label)}" style="${styleFor(n.kind)}" vertex="1" parent="1"><mxGeometry x="${n.x}" y="${n.y + contentOffset}" width="${n.w}" height="${n.h}" as="geometry"/></mxCell>`));
  cells.push(`<mxCell id="legend-label" value="READING THE DIAGRAM" style="text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontColor=#52677A;fontSize=10;fontStyle=1;spacing=0;" vertex="1" parent="1"><mxGeometry x="40" y="${d.height + 165}" width="260" height="14" as="geometry"/></mxCell>`);
  legend.forEach(([label, fill, stroke], i) => cells.push(`<mxCell id="legend${i}" value="${label}" style="rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=${fill};strokeColor=${stroke};strokeWidth=1.5;fontColor=${i === 1 ? '#FFFFFF' : '#173B57'};fontSize=10;fontStyle=1;align=center;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="${40 + i * 230}" y="${d.height + 184}" width="220" height="34" as="geometry"/></mxCell>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?><mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="VMMS diagram generator" version="24.7.17" type="device"><diagram id="${esc(d.file)}" name="${esc(d.title)}"><mxGraphModel dx="${d.width}" dy="${pageHeight}" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${d.width}" pageHeight="${pageHeight}" background="#F4F7FA" math="0" shadow="0"><root>${cells.join('')}</root></mxGraphModel></diagram></mxfile>`;
  writeFileSync(path.join(here, d.file), xml);
}
console.log(`Generated ${selectedDiagrams.length} detailed editable Draw.io diagrams.`);

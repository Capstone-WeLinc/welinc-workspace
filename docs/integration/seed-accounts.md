# Seed accounts

The test people every WeLinc system shares. Sign in with them at the portal:

| Where | Portal | Who's there |
|---|---|---|
| Your machine | `http://localhost:8000` | everyone below |
| Staging | `https://staging-portal.welinc.app` | everyone except the broken state accounts |

The passwords are public on purpose: these are test accounts only.

## Getting the emailed code

Admins (and `state.unverified@`) type a 6 digit code from their email when they sign in. Seed addresses aren't real inboxes, so:

- **Your machine:** the code is printed in the auth log: `docker logs welinc_auth_service`.
- **Staging:** the code goes to the team inbox `welinc.demo@gmail.com`. Each account has its own tag: `vrms.admin@welinc.com` gets mail at `welinc.demo+vrms.admin@gmail.com`, so search `to:welinc.demo+vrms.admin`. Ask the lead for access. On staging, VRMS notification email follows the same redirect, so a seed person's notifications land beside their codes.
- **Real addresses** (an account you made with your own Gmail) get real mail, on your machine too. Don't send codes or resets to real people while testing.

## Suite admin

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 9001 | `suite.admin@welinc.com` | Leonora Castillo | none (manages every account in the portal) | `admin1234` |

### VRMS office accounts

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 1101 | `vrms.admin@welinc.com` | Victor Ramos | VRMS Admin | `admin1234` |
| 1102 | `vrms.admin2@welinc.com` | Teresita Aquino | VRMS Admin | `admin1234` |
| 1103 | `vrms.admin3@welinc.com` | Gilbert Navarro | VRMS Admin | `admin1234` |
| 1104 | `vrms.admin4@welinc.com` | Marissa Domingo | VRMS Admin | `admin1234` |
| 1105 | `vrms.admin5@welinc.com` | Rodrigo Salazar | VRMS Admin | `admin1234` |
| 1201 | `vrms.chief@welinc.com` | Ramon Villanueva | VRMS Chief Mechanic | `chief1234` |
| 1202 | `vrms.chief2@welinc.com` | Alfredo Bautista | VRMS Chief Mechanic | `chief1234` |
| 1203 | `vrms.chief3@welinc.com` | Nestor Pineda | VRMS Chief Mechanic | `chief1234` |
| 1301 | `vrms.parts@welinc.com` | Rosalinda Mercado | VRMS Parts clerk (custom) | `ops1234` |
| 1302 | `vrms.parts2@welinc.com` | Jerome Lacson | VRMS Parts clerk (custom) | `ops1234` |
| 1303 | `vrms.parts3@welinc.com` | Analiza Dimaculangan | VRMS Parts clerk (custom) | `ops1234` |
| 1304 | `vrms.supervisor@welinc.com` | Efren Saldana | VRMS Garage supervisor (custom) | `chief1234` |
| 1305 | `vrms.supervisor2@welinc.com` | Wilfredo Castro | VRMS Garage supervisor (custom) | `chief1234` |

The two custom roles (`C_PARTS_CLERK`, `C_GARAGE_SUPERVISOR`) are made by the auth seed before it seeds the people (VRMS spec 0032, AC-19). Only VRMS has custom roles, so only VRMS people hold them.

### VMMMS office accounts

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 2101 | `vmms.admin@welinc.com` | Valerio Mercado | VMMMS Admin | `admin1234` |
| 2102 | `vmms.admin2@welinc.com` | Cristina Velasco | VMMMS Admin | `admin1234` |
| 2103 | `vmms.admin3@welinc.com` | Dominic Sison | VMMMS Admin | `admin1234` |
| 2104 | `vmms.admin4@welinc.com` | Rowena Manalo | VMMMS Admin | `admin1234` |
| 2105 | `vmms.admin5@welinc.com` | Leonardo Abad | VMMMS Admin | `admin1234` |
| 2301 | `vmms.chief@welinc.com` | Ramon Garcia | VMMMS Chief Mechanic | `chief1234` |
| 2302 | `vmms.chief2@welinc.com` | Diego Martinez | VMMMS Chief Mechanic | `chief1234` |
| 2303 | `vmms.chief3@welinc.com` | Ariel Macaraeg | VMMMS Chief Mechanic | `chief1234` |
| 2304 | `vmms.chief4@welinc.com` | Benigno Tuazon | VMMMS Chief Mechanic | `chief1234` |
| 2305 | `vmms.chief5@welinc.com` | Celso Ramirez | VMMMS Chief Mechanic | `chief1234` |
| 2201 | `vmms.ops@welinc.com` | Oscar Ramos | VMMMS Operations | `ops1234` |
| 2202 | `vmms.ops2@welinc.com` | Imelda Fajardo | VMMMS Operations | `ops1234` |
| 2203 | `vmms.ops3@welinc.com` | Rafael Ilagan | VMMMS Operations | `ops1234` |
| 2204 | `vmms.ops4@welinc.com` | Josefina Dela Paz | VMMMS Operations | `ops1234` |
| 2205 | `vmms.ops5@welinc.com` | Noel Samonte | VMMMS Operations | `ops1234` |
| 2401 | `vmms.mech@welinc.com` | Ramil Aquino | VMMMS Mechanic | `mechanic1234` |

`vmms.mech@` is the one person who holds VMMMS Mechanic and nothing else (suite spec 0014, AC-8). The VMMMS web app admits only Admin and Operations, so the portal shows them the phone only state, and the checker uses them for the `APP_NOT_ALLOWED` checks.

### BMS office accounts

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 3101 | `bms.admin@welinc.com` | Bernardo Mendoza | BMS Admin | `admin1234` |
| 3102 | `bms.admin2@welinc.com` | Evangeline Cortez | BMS Admin | `admin1234` |
| 3103 | `bms.admin3@welinc.com` | Patrick Yap | BMS Admin | `admin1234` |
| 3104 | `bms.admin4@welinc.com` | Gemma Lualhati | BMS Admin | `admin1234` |
| 3105 | `bms.admin5@welinc.com` | Raul Tan | BMS Admin | `admin1234` |
| 3301 | `bms.cs@welinc.com` | Clara Reyes | BMS Customer Support | `cs1234` |
| 3302 | `bms.cs2@welinc.com` | Angelica Ong | BMS Customer Support | `cs1234` |
| 3303 | `bms.cs3@welinc.com` | Mylene Serrano | BMS Customer Support | `cs1234` |
| 3304 | `bms.cs4@welinc.com` | Jonathan Lim | BMS Customer Support | `cs1234` |
| 3305 | `bms.cs5@welinc.com` | Kristine Valencia | BMS Customer Support | `cs1234` |
| 3201 | `bms.ops@welinc.com` | Oscar Santos | BMS Operations | `ops1234` |
| 3202 | `bms.ops2@welinc.com` | Melchor Agustin | BMS Operations | `ops1234` |
| 3203 | `bms.ops3@welinc.com` | Liza Montemayor | BMS Operations | `ops1234` |
| 3204 | `bms.ops4@welinc.com` | Hernani Cabral | BMS Operations | `ops1234` |
| 3205 | `bms.ops5@welinc.com` | Susana Ventura | BMS Operations | `ops1234` |

### Multi system accounts

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 4001 | `multi.chief@welinc.com` | Teodoro Manalastas | VRMS Chief Mechanic, VMMMS Chief Mechanic | `chief1234` |
| 4002 | `multi.admin@welinc.com` | Felicidad Roxas | VRMS Admin, VMMMS Admin | `admin1234` |
| 4003 | `multi.mixed@welinc.com` | Arturo Pangilinan | VRMS Chief Mechanic, VMMMS Operations | `chief1234` |
| 4004 | `multi.lead@welinc.com` | Corazon Villareal | VRMS Chief Mechanic, VMMMS Operations, BMS Operations | `chief1234` |

### Broken state accounts

| Id | Email | Name | Roles | Password | State |
|---|---|---|---|---|---|
| 5001 | `state.locked@welinc.com` | Lito Concepcion | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` | locked |
| 5002 | `state.deactivated@welinc.com` | Nonoy Evangelista | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` | deactivated |
| 5003 | `state.unverified@welinc.com` | Bong Rivera | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` | unverified |
| 5004 | `state.deleted@welinc.com` | Junjun Marquez | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` | deleted |

### Mechanics and crew

**Named mechanics** (the ones to use first):

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 4101 | `mech.juan@welinc.com` | Juan dela Cruz | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` |
| 4102 | `mech.pedro@welinc.com` | Pedro Santos | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` |
| 4103 | `mech.rommel@welinc.com` | Rommel Cruz | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` |
| 4104 | `mech.isabel@welinc.com` | Isabel Reyes | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` |
| 4105 | `mech.carl@welinc.com` | Carl Santos | VRMS Mechanic, VMMMS Mechanic | `mechanic1234` |

**BMS drivers:**

| Id | Email | Name | Roles | Password | Phone |
|---|---|---|---|---|---|
| 3401 | `driver.ramon@welinc.com` | Ramon Dela Cruz | BMS Driver | `driver1234` | `+639171234501` |
| 3402 | `driver.danilo@welinc.com` | Danilo Ramos | BMS Driver | `driver1234` | `+639171234502` |
| 3403 | `driver.edgardo@welinc.com` | Edgardo Santos | BMS Driver | `driver1234` | `+639171234503` |
| 3404 | `driver.eduardo@welinc.com` | Eduardo Bautista | BMS Driver | `driver1234` | `+639171234504` |
| 3405 | `driver.rogelio@welinc.com` | Rogelio Mendoza | BMS Driver | `driver1234` | `+639171234505` |
| 3406 | `driver.ernesto@welinc.com` | Ernesto Villanueva | BMS Driver | `driver1234` | `+639171234506` |
| 3407 | `driver.alberto@welinc.com` | Alberto Garcia | BMS Driver | `driver1234` | `+639171234507` |
| 3408 | `driver.ricardo@welinc.com` | Ricardo Aquino | BMS Driver | `driver1234` | `+639171234508` |
| 3409 | `driver.fernando@welinc.com` | Fernando Castillo | BMS Driver | `driver1234` | `+639171234509` |
| 3410 | `driver.manuel@welinc.com` | Manuel Reyes | BMS Driver | `driver1234` | `+639171234510` |
| 3411 | `driver.jose@welinc.com` | Jose Navarro | BMS Driver | `driver1234` | `+639171234511` |
| 3412 | `driver.antonio@welinc.com` | Antonio Flores | BMS Driver | `driver1234` | `+639171234512` |
| 3413 | `driver.rolando@welinc.com` | Rolando Pangilinan | BMS Driver | `driver1234` | `+639171234513` |
| 3414 | `driver.wilfredo@welinc.com` | Wilfredo Dizon | BMS Driver | `driver1234` | `+639171234514` |
| 3415 | `driver.romeo@welinc.com` | Romeo Lagman | BMS Driver | `driver1234` | `+639171234515` |
| 3416 | `driver.alfredo@welinc.com` | Alfredo Sison | BMS Driver | `driver1234` | `+639171234516` |
| 3417 | `driver.leonardo@welinc.com` | Leonardo Macaraeg | BMS Driver | `driver1234` | `+639171234517` |
| 3418 | `driver.gregorio@welinc.com` | Gregorio Tolentino | BMS Driver | `driver1234` | `+639171234518` |
| 3419 | `driver.nestor@welinc.com` | Nestor Bernardo | BMS Driver | `driver1234` | `+639171234519` |
| 3420 | `driver.arturo@welinc.com` | Arturo Cabrera | BMS Driver | `driver1234` | `+639171234520` |
| 3421 | `driver.virgilio@welinc.com` | Virgilio Dimaculangan | BMS Driver | `driver1234` | `+639171234521` |
| 3422 | `driver.rodrigo@welinc.com` | Rodrigo Samson | BMS Driver | `driver1234` | `+639171234522` |
| 3423 | `driver.reynaldo@welinc.com` | Reynaldo Valdez | BMS Driver | `driver1234` | `+639171234523` |
| 3424 | `driver.domingo@welinc.com` | Domingo Ilagan | BMS Driver | `driver1234` | `+639171234524` |

**BMS helpers:**

| Id | Email | Name | Roles | Password | Phone |
|---|---|---|---|---|---|
| 3501 | `helper.markanthony@welinc.com` | Mark Anthony Cruz | BMS Helper | `helper1234` | `+639172350001` |
| 3502 | `helper.johnpaul@welinc.com` | John Paul Reyes | BMS Helper | `helper1234` | `+639172350002` |
| 3503 | `helper.christian@welinc.com` | Christian Bautista | BMS Helper | `helper1234` | `+639172350003` |
| 3504 | `helper.jerome@welinc.com` | Jerome Santos | BMS Helper | `helper1234` | `+639172350004` |
| 3505 | `helper.kevin@welinc.com` | Kevin Mendoza | BMS Helper | `helper1234` | `+639172350005` |
| 3506 | `helper.ryan@welinc.com` | Ryan Villanueva | BMS Helper | `helper1234` | `+639172350006` |
| 3507 | `helper.joshua@welinc.com` | Joshua Garcia | BMS Helper | `helper1234` | `+639172350007` |
| 3508 | `helper.markjoseph@welinc.com` | Mark Joseph Aquino | BMS Helper | `helper1234` | `+639172350008` |
| 3509 | `helper.carlo@welinc.com` | Carlo Castillo | BMS Helper | `helper1234` | `+639172350009` |
| 3510 | `helper.jayson@welinc.com` | Jayson Torres | BMS Helper | `helper1234` | `+639172350010` |
| 3511 | `helper.arnel@welinc.com` | Arnel Ramos | BMS Helper | `helper1234` | `+639172350011` |
| 3512 | `helper.rodel@welinc.com` | Rodel Fernandez | BMS Helper | `helper1234` | `+639172350012` |
| 3513 | `helper.jomar@welinc.com` | Jomar Pascual | BMS Helper | `helper1234` | `+639172350013` |
| 3514 | `helper.renato@welinc.com` | Renato Salazar | BMS Helper | `helper1234` | `+639172350014` |
| 3515 | `helper.dennis@welinc.com` | Dennis Ocampo | BMS Helper | `helper1234` | `+639172350015` |
| 3516 | `helper.allan@welinc.com` | Allan Domingo | BMS Helper | `helper1234` | `+639172350016` |
| 3517 | `helper.vincent@welinc.com` | Vincent Manalo | BMS Helper | `helper1234` | `+639172350017` |
| 3518 | `helper.jerwin@welinc.com` | Jerwin Soriano | BMS Helper | `helper1234` | `+639172350018` |
| 3519 | `helper.paolo@welinc.com` | Paolo Mercado | BMS Helper | `helper1234` | `+639172350019` |
| 3520 | `helper.bryan@welinc.com` | Bryan Galang | BMS Helper | `helper1234` | `+639172350020` |
| 3521 | `helper.jericho@welinc.com` | Jericho Lim | BMS Helper | `helper1234` | `+639172350021` |
| 3522 | `helper.ronnie@welinc.com` | Ronnie De Guzman | BMS Helper | `helper1234` | `+639172350022` |
| 3523 | `helper.aldrin@welinc.com` | Aldrin Panganiban | BMS Helper | `helper1234` | `+639172350023` |
| 3524 | `helper.marvin@welinc.com` | Marvin Esguerra | BMS Helper | `helper1234` | `+639172350024` |
| 3525 | `helper.junjun@welinc.com` | Junjun Mallari | BMS Helper | `helper1234` | `+639172350025` |
| 3526 | `helper.rey@welinc.com` | Rey Abad | BMS Helper | `helper1234` | `+639172350026` |
| 3527 | `helper.noel@welinc.com` | Noel Cunanan | BMS Helper | `helper1234` | `+639172350027` |
| 3528 | `helper.jhun@welinc.com` | Jhun Bautista | BMS Helper | `helper1234` | `+639172350028` |
| 3529 | `helper.elmer@welinc.com` | Elmer Roque | BMS Helper | `helper1234` | `+639172350029` |
| 3530 | `helper.rommel@welinc.com` | Rommel David | BMS Helper | `helper1234` | `+639172350030` |
| 3531 | `helper.jefferson@welinc.com` | Jefferson Cortez | BMS Helper | `helper1234` | `+639172350031` |
| 3532 | `helper.arvin@welinc.com` | Arvin Dela Rosa | BMS Helper | `helper1234` | `+639172350032` |
| 3533 | `helper.ramil@welinc.com` | Ramil Saldana | BMS Helper | `helper1234` | `+639172350033` |
| 3534 | `helper.jonathan@welinc.com` | Jonathan Yap | BMS Helper | `helper1234` | `+639172350034` |
| 3535 | `helper.eric@welinc.com` | Eric Gatchalian | BMS Helper | `helper1234` | `+639172350035` |
| 3536 | `helper.michael@welinc.com` | Michael Villareal | BMS Helper | `helper1234` | `+639172350036` |
| 3537 | `helper.raymond@welinc.com` | Raymond Sarmiento | BMS Helper | `helper1234` | `+639172350037` |
| 3538 | `helper.alvin@welinc.com` | Alvin Tiongson | BMS Helper | `helper1234` | `+639172350038` |
| 3539 | `helper.ariel@welinc.com` | Ariel Quiambao | BMS Helper | `helper1234` | `+639172350039` |
| 3540 | `helper.jun@welinc.com` | Jun Pineda | BMS Helper | `helper1234` | `+639172350040` |
| 3541 | `helper.benjie@welinc.com` | Benjie Alcantara | BMS Helper | `helper1234` | `+639172350041` |
| 3542 | `helper.edwin@welinc.com` | Edwin Lacsamana | BMS Helper | `helper1234` | `+639172350042` |

<details>
<summary><strong>Bulk mechanics</strong> (10, ids 4201 to 4210, VRMS Mechanic and VMMMS Mechanic, password <code>mechanic1234</code>)</summary>

| Id | Email | Name |
|---|---|---|
| 4201 | `edgardo.gonzales1@welinc.com` | Edgardo Gonzales |
| 4202 | `ramon.bulaon2@welinc.com` | Ramon Bulaon |
| 4203 | `arnel.perez3@welinc.com` | Arnel Perez |
| 4204 | `bernardo.aquino4@welinc.com` | Bernardo Aquino |
| 4205 | `catalino.torres5@welinc.com` | Catalino Torres |
| 4206 | `dionisio.delacruz6@welinc.com` | Dionisio dela Cruz |
| 4207 | `juan.panganiban7@welinc.com` | Juan Panganiban |
| 4208 | `pedro.lopez8@welinc.com` | Pedro Lopez |
| 4209 | `rommel.sebastian9@welinc.com` | Rommel Sebastian |
| 4210 | `roberto.guzman10@welinc.com` | Roberto Guzman |

</details>

Drivers and helpers carry a `+63` phone. VRMS spec 0032 (AC-19a) grew the crew to 24 drivers and 42 helpers and removed bulk mechanics 4211 to 4260 and `vrms.chief4@` and `vrms.chief5@`; the auth seed deletes removed people like a portal delete. BMS no longer gives crew an employee ID (spec bms/0012), so they're matched by their account id.

`vmms.mech@` holds only VMMMS Mechanic, so the VMMMS web app turns them away (phone app only). The `multi.*` people hold two or three systems: they land on the launcher after sign in, while a one system person goes straight in.

## What the broken accounts show

These exist only on your machine, never on staging.

| Account | Login answers |
|---|---|
| `state.locked@` | 403 `ACCOUNT_LOCKED` with `isLocked: true` and `lockedUntil` (suite spec 0015: a lock runs out after 15 minutes; a reseed starts a fresh one) |
| `state.deactivated@` | Right password: 403 `ACCOUNT_INACTIVE` "This account is deactivated." Wrong password: 401 "Invalid credentials", like any account |
| `state.deleted@` | 401 "Invalid credentials" (soft deleted; its roles stay) |
| `state.unverified@` | The right password answers the email step (200 `EMAIL_VERIFICATION_REQUIRED`, spec 0009), not a session: the portal and the mobile login ask for the 6 digit code emailed to it. Once the code is used it signs in like anyone else, until the next `npm run seed` makes it unverified again. Locally, run welinc-auth with SMTP blank so the code prints in its log instead of going out as real mail |

A reseed puts each one back in its state.

## Commands

Run these in `welinc-auth`.

| Command | What it does |
|---|---|
| `npm run seed` | Puts every seed person back to their listed state, then rewrites a year of seeded history: sign ins, deletion requests, the suite admin's temporary access, a few live sessions that can't be used to sign in, and the custom roles' history (VRMS spec 0032). Only rows the seed made are replaced; accounts and history you made by hand stay. `SEED=<n>` gives another story. Safe to run again |
| `npm run seed -- --reset` | Deletes every user first, then seeds. Local only |
| `npm run seed:check -- <path>` | Checks that your copy of `people.json` matches welinc-auth's |

The seed stops without writing anything if an email it needs is already taken by an account you made by hand. Free that email, or use `--reset` locally.

Staging is seeded by the lead, never from your machine.

## Ids

Every person has a fixed id: `00000000-0000-4000-8000-` plus a 12 digit number. First digit: 1 VRMS, 2 VMMMS, 3 BMS, 4 more than one system, 5 broken account, 9 suite admin. Second digit: the role. Last two: the person.

An id is one person forever, never reused.

## Using the seed people in your own seed

`welinc-auth/prisma/seeds/people.json` is the only list of seed people. Your seed never creates users. It links its own rows (mechanics, crew, bookings) to these people:

1. Keep a byte for byte copy of `people.json` in your seed folder, with `<path>/people.json text eol=lf` in `.gitattributes`.
2. After each pull of welinc-auth, check it from the workspace root: `npm --prefix welinc-auth run seed:check -- <your repo>/<path>/people.json`.
3. Find people by email or role, never by a typed id, and put their id in your column (`userId`, `authUserId`, `actorUserId`).

VRMS's version: `welinc-backend-vrms/prisma/seeds/shared-ids.ts`.

Need a new person or role? Ask the lead to add them to `people.json`, then copy the file again.

To line your demo data up with VRMS (the same trucks, drivers, referrals and expedites, and one reseed order for the whole suite), see the proposal in [demo-data.md](demo-data.md).

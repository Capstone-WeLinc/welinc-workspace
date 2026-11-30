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
| 1204 | `vrms.chief4@welinc.com` | Lorna Galang | VRMS Chief Mechanic | `chief1234` |
| 1205 | `vrms.chief5@welinc.com` | Efren Lacson | VRMS Chief Mechanic | `chief1234` |

### VMMS office accounts

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 2101 | `vmms.admin@welinc.com` | Valerio Mercado | VMMS Admin | `admin1234` |
| 2102 | `vmms.admin2@welinc.com` | Cristina Velasco | VMMS Admin | `admin1234` |
| 2103 | `vmms.admin3@welinc.com` | Dominic Sison | VMMS Admin | `admin1234` |
| 2104 | `vmms.admin4@welinc.com` | Rowena Manalo | VMMS Admin | `admin1234` |
| 2105 | `vmms.admin5@welinc.com` | Leonardo Abad | VMMS Admin | `admin1234` |
| 2301 | `vmms.chief@welinc.com` | Ramon Garcia | VMMS Chief Mechanic | `chief1234` |
| 2302 | `vmms.chief2@welinc.com` | Diego Martinez | VMMS Chief Mechanic | `chief1234` |
| 2303 | `vmms.chief3@welinc.com` | Ariel Macaraeg | VMMS Chief Mechanic | `chief1234` |
| 2304 | `vmms.chief4@welinc.com` | Benigno Tuazon | VMMS Chief Mechanic | `chief1234` |
| 2305 | `vmms.chief5@welinc.com` | Celso Ramirez | VMMS Chief Mechanic | `chief1234` |
| 2201 | `vmms.ops@welinc.com` | Oscar Ramos | VMMS Operations | `ops1234` |
| 2202 | `vmms.ops2@welinc.com` | Imelda Fajardo | VMMS Operations | `ops1234` |
| 2203 | `vmms.ops3@welinc.com` | Rafael Ilagan | VMMS Operations | `ops1234` |
| 2204 | `vmms.ops4@welinc.com` | Josefina Dela Paz | VMMS Operations | `ops1234` |
| 2205 | `vmms.ops5@welinc.com` | Noel Samonte | VMMS Operations | `ops1234` |
| 2401 | `vmms.mech@welinc.com` | Ramil Aquino | VMMS Mechanic | `mechanic1234` |

`vmms.mech@` is the one person who holds VMMS Mechanic and nothing else (suite spec 0014, AC-8). The VMMS web app admits only Admin and Operations, so the portal shows them the phone only state, and the checker uses them for the `APP_NOT_ALLOWED` checks.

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
| 4001 | `multi.chief@welinc.com` | Teodoro Manalastas | VRMS Chief Mechanic, VMMS Chief Mechanic | `chief1234` |
| 4002 | `multi.admin@welinc.com` | Felicidad Roxas | VRMS Admin, VMMS Admin | `admin1234` |
| 4003 | `multi.mixed@welinc.com` | Arturo Pangilinan | VRMS Chief Mechanic, VMMS Operations | `chief1234` |
| 4004 | `multi.lead@welinc.com` | Corazon Villareal | VRMS Chief Mechanic, VMMS Operations, BMS Operations | `chief1234` |

### Broken state accounts

| Id | Email | Name | Roles | Password | State |
|---|---|---|---|---|---|
| 5001 | `state.locked@welinc.com` | Lito Concepcion | VRMS Mechanic, VMMS Mechanic | `mechanic1234` | locked |
| 5002 | `state.deactivated@welinc.com` | Nonoy Evangelista | VRMS Mechanic, VMMS Mechanic | `mechanic1234` | deactivated |
| 5003 | `state.unverified@welinc.com` | Bong Rivera | VRMS Mechanic, VMMS Mechanic | `mechanic1234` | unverified |
| 5004 | `state.deleted@welinc.com` | Junjun Marquez | VRMS Mechanic, VMMS Mechanic | `mechanic1234` | deleted |

### Mechanics and crew

**Named mechanics** (the ones to use first):

| Id | Email | Name | Roles | Password |
|---|---|---|---|---|
| 4101 | `mech.juan@welinc.com` | Juan dela Cruz | VRMS Mechanic, VMMS Mechanic | `mechanic1234` |
| 4102 | `mech.pedro@welinc.com` | Pedro Santos | VRMS Mechanic, VMMS Mechanic | `mechanic1234` |
| 4103 | `mech.rommel@welinc.com` | Rommel Cruz | VRMS Mechanic, VMMS Mechanic | `mechanic1234` |
| 4104 | `mech.isabel@welinc.com` | Isabel Reyes | VRMS Mechanic, VMMS Mechanic | `mechanic1234` |
| 4105 | `mech.carl@welinc.com` | Carl Santos | VRMS Mechanic, VMMS Mechanic | `mechanic1234` |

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

<details>
<summary><strong>Bulk mechanics</strong> (60, ids 4201 to 4260, VRMS Mechanic and VMMS Mechanic, password <code>mechanic1234</code>)</summary>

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
| 4211 | `generoso.ramos11@welinc.com` | Generoso Ramos |
| 4212 | `jaime.reyes12@welinc.com` | Jaime Reyes |
| 4213 | `manuel.mendoza13@welinc.com` | Manuel Mendoza |
| 4214 | `restituto.mercado14@welinc.com` | Restituto Mercado |
| 4215 | `reynaldo.bautista15@welinc.com` | Reynaldo Bautista |
| 4216 | `salvador.tolentino16@welinc.com` | Salvador Tolentino |
| 4217 | `vicente.ocampo17@welinc.com` | Vicente Ocampo |
| 4218 | `wilfredo.soriano18@welinc.com` | Wilfredo Soriano |
| 4219 | `renato.castillo19@welinc.com` | Renato Castillo |
| 4220 | `gregorio.delrosario20@welinc.com` | Gregorio del Rosario |
| 4221 | `leopoldo.corpuz21@welinc.com` | Leopoldo Corpuz |
| 4222 | `rolando.cruz22@welinc.com` | Rolando Cruz |
| 4223 | `armando.castro23@welinc.com` | Armando Castro |
| 4224 | `francisco.pascual24@welinc.com` | Francisco Pascual |
| 4225 | `ernesto.dizon25@welinc.com` | Ernesto Dizon |
| 4226 | `fernando.garcia26@welinc.com` | Fernando Garcia |
| 4227 | `mario.villanueva27@welinc.com` | Mario Villanueva |
| 4228 | `antonio.espiritu28@welinc.com` | Antonio Espiritu |
| 4229 | `joseph.gomez29@welinc.com` | Joseph Gomez |
| 4230 | `alberto.santiago30@welinc.com` | Alberto Santiago |
| 4231 | `ricardo.valdez31@welinc.com` | Ricardo Valdez |
| 4232 | `ferdinand.santos32@welinc.com` | Ferdinand Santos |
| 4233 | `eduardo.gonzales33@welinc.com` | Eduardo Gonzales |
| 4234 | `roger.bulaon34@welinc.com` | Roger Bulaon |
| 4235 | `enrique.perez35@welinc.com` | Enrique Perez |
| 4236 | `luis.aquino36@welinc.com` | Luis Aquino |
| 4237 | `carlos.torres37@welinc.com` | Carlos Torres |
| 4238 | `oscar.delacruz38@welinc.com` | Oscar dela Cruz |
| 4239 | `winston.panganiban39@welinc.com` | Winston Panganiban |
| 4240 | `benjamin.lopez40@welinc.com` | Benjamin Lopez |
| 4241 | `danilo.sebastian41@welinc.com` | Danilo Sebastian |
| 4242 | `edgardo.guzman42@welinc.com` | Edgardo Guzman |
| 4243 | `ramon.ramos43@welinc.com` | Ramon Ramos |
| 4244 | `arnel.reyes44@welinc.com` | Arnel Reyes |
| 4245 | `bernardo.mendoza45@welinc.com` | Bernardo Mendoza |
| 4246 | `catalino.mercado46@welinc.com` | Catalino Mercado |
| 4247 | `dionisio.bautista47@welinc.com` | Dionisio Bautista |
| 4248 | `juan.tolentino48@welinc.com` | Juan Tolentino |
| 4249 | `pedro.ocampo49@welinc.com` | Pedro Ocampo |
| 4250 | `rommel.soriano50@welinc.com` | Rommel Soriano |
| 4251 | `roberto.castillo51@welinc.com` | Roberto Castillo |
| 4252 | `generoso.delrosario52@welinc.com` | Generoso del Rosario |
| 4253 | `jaime.corpuz53@welinc.com` | Jaime Corpuz |
| 4254 | `manuel.cruz54@welinc.com` | Manuel Cruz |
| 4255 | `restituto.castro55@welinc.com` | Restituto Castro |
| 4256 | `reynaldo.pascual56@welinc.com` | Reynaldo Pascual |
| 4257 | `salvador.dizon57@welinc.com` | Salvador Dizon |
| 4258 | `vicente.garcia58@welinc.com` | Vicente Garcia |
| 4259 | `wilfredo.villanueva59@welinc.com` | Wilfredo Villanueva |
| 4260 | `renato.espiritu60@welinc.com` | Renato Espiritu |

</details>

Drivers and helpers carry a `+63` phone. BMS no longer gives crew an employee ID (spec bms/0012), so they're matched by their account id.

`vmms.mech@` holds only VMMS Mechanic, so the VMMS web app turns them away (phone app only). The `multi.*` people hold two or three systems: they land on the launcher after sign in, while a one system person goes straight in.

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
| `npm run seed` | Puts every seed person back to their listed state. Accounts you made by hand stay. Safe to run again |
| `npm run seed -- --reset` | Deletes every user first, then seeds. Local only |
| `npm run seed:check -- <path>` | Checks that your copy of `people.json` matches welinc-auth's |

The seed stops without writing anything if an email it needs is already taken by an account you made by hand. Free that email, or use `--reset` locally.

Staging is seeded by the lead, never from your machine.

## Ids

Every person has a fixed id: `00000000-0000-4000-8000-` plus a 12 digit number. First digit: 1 VRMS, 2 VMMS, 3 BMS, 4 more than one system, 5 broken account, 9 suite admin. Second digit: the role. Last two: the person.

An id is one person forever, never reused.

## Using the seed people in your own seed

`welinc-auth/prisma/seeds/people.json` is the only list of seed people. Your seed never creates users. It links its own rows (mechanics, crew, bookings) to these people:

1. Keep a byte for byte copy of `people.json` in your seed folder, with `<path>/people.json text eol=lf` in `.gitattributes`.
2. After each pull of welinc-auth, check it from the workspace root: `npm --prefix welinc-auth run seed:check -- <your repo>/<path>/people.json`.
3. Find people by email or role, never by a typed id, and put their id in your column (`userId`, `authUserId`, `actorUserId`).

VRMS's version: `welinc-backend-vrms/prisma/seeds/shared-ids.ts`.

Need a new person or role? Ask the lead to add them to `people.json`, then copy the file again.

To line your demo data up with VRMS (the same trucks, drivers, referrals and expedites, and one reseed order for the whole suite), see the proposal in [demo-data.md](demo-data.md).

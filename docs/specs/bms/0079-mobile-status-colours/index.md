# 0079: BMS mobile OneUI alignment and status colours

Status: implemented in `welinc-mobile-bms`.

Decision history: [rationale.md](rationale.md). Verification: [verify.md](verify.md).

## 1. Mobile visual alignment

The BMS mobile app's auth, profile, navigation and screen styling follow the OneUI visual direction used by the VRMS/VMMMS mobile apps. This applies to the mobile app only; desktop interface are unchanged.

- Main pages and forms use the Profile's light-blue page background, with white content
  cards and dark, readable text.
- Page headers align with Profile and respect the phone safe area.
- Tab icons and labels are larger; Post Service wraps onto two lines, while Notifications uses a smaller label to fit.

## 2. Job orders

The shared mobile job-order status pill uses the same semantic colours throughout the
screens that display job-order status:

| Status | Colour | Meaning |
|---|---|---|
| Pending | Grey | Not started or waiting |
| Ongoing | Blue | In progress |
| Completed | Green | Successfully finished |

`Cancelled` is not currently part of the mobile `BookingStatus` type or the local
job-order database constraint. This change does not add a new status or migration.

## 3. Post-service

The post-service list uses status badges to distinguish its workflow states:

| State | Colour | When shown |
|---|---|---|
| Pending Verification | Blue | A submitted record is awaiting review |
| For Revision | Amber | The record was returned for correction |
| Issue Reported | Amber | The record has `issueReported` set; this can appear alongside its workflow state |
| Finalized | Green | Customer Service has finalized the record |

The finalized notice in the record form also uses green. Record delivery feedback remains separate from the workflow state: waiting-to-send feedback is blue and a blocked send is red.

## 4. Leave requests

Pending leave requests are blue, approved requests are green, and rejected requests are red. Existing grey styling for withdrawn requests and offline/sync-pending states is unchanged.

No backend status values or persistence rules are changed by this UI update.

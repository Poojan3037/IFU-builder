# Step-by-step Procedures with pictures

Status: ready-for-agent

Vocabulary follows `GLOSSARY.md`. Respects ADR-0001 (Released Versions keep their legacy procedure text and layout).

## Problem Statement

An IFU should show someone how to use a device. Today the exported PDF is only text: directions are typed into a general rich-text box, look like every other Section, cannot contain pictures, and cannot tie a safety message to the action it concerns. An author can mark a single paragraph complete as "Step-by-step use".

## Solution

Authors build Procedures from structured Steps. Each Step has one action and may have a Step Picture, a Warning, a Caution and an Expected Result. The preview and PDF show large, automatically numbered Steps with pictures alongside. Existing drafts are converted without losing text; Released Versions do not change.

## User Stories

### Writing Procedures

1. As an author, I want to add Steps one at a time, so that each action is separate and clear.
2. As an author, I want Steps numbered automatically, so that numbering stays correct when I edit.
3. As an author, I want to reorder and delete Steps, so that I can correct the sequence.
4. As an author using a keyboard, I want move-up and move-down controls, so that I can reorder without dragging.
5. As an author, I want several named Procedures in "Step-by-step use", so that tasks such as "Start up" and "Shut down" are separate.
6. As an author of a simple device, I want to start with one unnamed Procedure, so that I am not asked for unnecessary detail.
7. As an author, I want Preparation, After use and the reprocessing Method written as Steps, so that every action in the IFU reads the same way.
8. As an author, I want to add an Expected Result, so that users can tell that a Step worked.
9. As an author, I want to attach a Warning or a Caution to a Step, so that it is read before the action.
10. As an author, I want my work autosaved, so that I do not lose Steps.
11. As an author, I want errors shown on the Step concerned, so that I can fix them quickly.

### Pictures

12. As an author, I want to add, replace and remove a Step Picture, so that the action is shown as well as described.
13. As an author, I want large photos shrunk automatically, so that I can use pictures from my phone.
14. As an author, I want hidden photo data such as location removed, so that I do not publish it.
15. As an author, I want a clear message when a file is unsuitable, so that I know what to use instead.
16. As an author, I want to describe each picture, so that people using assistive technology understand it.
17. As an author, I want my pictures visible only to me until I export, so that unreleased designs stay private.

### Reading the IFU

18. As a device user, I want large numbered Steps with pictures alongside, so that I can follow them while working.
19. As a device user, I want a Step kept on one page, so that its picture and safety messages are never separated.
20. As a device user with a black-and-white print, I want alerts marked with a word and an icon, so that I can recognise them without colour.
21. As a Hindi reader, I want alert and Expected Result labels in Hindi in a Hindi export, so that the labels match the document.
22. As an author, I want the preview to match the PDF, so that there are no surprises after export.

### Existing work and compliance

23. As an author with a draft, I want my existing directions turned into Steps, so that I do not have to retype them.
24. As an author, I want to be told that converted Steps need review, so that a wrong split is not released.
25. As an author, I want over-long converted text kept and flagged, so that no safety content is lost.
26. As an author, I want Released Versions unchanged, so that a re-export matches what I released.
27. As an author, I want pictures in a Released Version kept when I edit a later version, so that the older version stays complete.
28. As an author, I want duplicates to include Procedures and pictures, so that I can start from similar work.
29. As an author, I want export blocked when Steps are missing or empty, so that I do not ship incomplete directions.
30. As an author, I want advice about weak Procedures without being blocked, so that I can use my judgement.
31. As an account owner, I want my pictures deleted with my account, so that my data does not remain.

## Implementation Decisions

### Content model

- Add a reusable Procedure field type to the section catalogue, alongside rich text. Use it for Preparation, Step-by-step use, After use and the reprocessing Method. All other fields remain rich text.
- Step-by-step use holds 1–10 Procedures. A name is required on each once there are two or more. The other three fields hold exactly one Procedure, named by the field.
- A Step has a stable identifier, a required instruction, and an optional Warning, Caution, Expected Result and Step Picture. A Step may have both a Warning and a Caution. All text is plain text.
- Limits: 500 characters per instruction; 300 per Warning, Caution or Expected Result; 50 Steps per Procedure; 200 per picture description; 12 lines per text, so a Step always fits on one page.
- Store Procedures in the existing section JSON as structured values, not HTML. Client and server share one zod schema.
- Draft saves accept incomplete Steps and converted content over the limits. Marking a Section complete enforces every rule. Draft saves still need an overall size cap.

### Converting existing text

- Conversion is a pure function applied when a non-completed document is read. The structured form is stored on the next save, so no bulk data migration is needed.
- Each numbered-list item becomes a Step, as does each line starting with a number such as "1.". Every other paragraph or list item becomes its own Step. The typed number is removed. Text is never dropped or shortened; bold, italic and underline are not kept.
- Until the author reviews it and marks it complete again, a converted Section counts as incomplete, and any earlier passing compliance check does not permit export. This includes documents already in the Ready state.
- Completed documents use the legacy rich-text path (ADR-0001).

### Pictures

- Accept JPG and PNG up to 5 MB, one per Step, always optional. A short description is required to mark the Section complete when a picture is present.
- The browser shrinks a picture to about 1,600 px on its longest side and re-encodes it, which removes embedded metadata. It always sends JPEG, aiming for at most 400 KB. No new package is needed.
- The server does not trust the browser: it checks the session, document ownership, that the document is not completed, the actual file signature, dimensions and size. It strips any metadata that remains and rejects files that cannot be validated. Shrunken pictures fit the default Server Action body limit.
- Record each picture in the database with its owner, and store the file through the existing private storage adapter. Follow the `prisma-schema-change` workflow.
- Serve pictures through an ownership-checked route. A picture belonging to someone else is indistinguishable from a missing one.
- When saving, verify that every referenced picture belongs to the signed-in user.
- Stored pictures are immutable; replacing one creates a new record. Clean up in the background after an upload, once a picture is a day old. Remove a file only when no document (including a soft-deleted one) or version snapshot uses it. Duplicates may share a picture.
- Account deletion removes all of the user's picture files, and the account data export lists the pictures.
- Rate-limit uploads per user.

### Preview and PDF

- Extend the shared document builder so a block is either rich text or a Procedure. Preview and PDF both use it.
- Each Step is a row: large number on the left, then Warning, Caution, instruction and Expected Result, with any picture on the right. Without a picture, text uses the full width. The picture's description is printed beneath it, because the PDF library cannot embed alternative text.
- A Step never splits across pages. Preview pagination must allow for picture height.
- Alerts use an icon and a word as well as colour. Labels are translated in the English and Hindi document strings; author-written text is not translated.
- Load pictures in parallel before rendering. If one cannot be loaded, fail the export with a clear message; never omit it silently.
- Keep the existing target of p95 under 3 seconds.

### Compliance

- Blocking: a required Procedure field with no Steps, or a Step with an empty instruction.
- Advisory: a Step-by-step use Procedure with only one Step; a Step that seems to contain several actions; no pictures in Instructions for Use when the device is for lay users.
- These replace the character-minimum checks for Procedure fields.
- Text in Steps, including alerts, is available to existing text-based rules. Step Alerts do not satisfy the statements required in Warnings & Precautions.

### Delivery

- Follow the project conventions: container/presentational split, 300-line component limit, no new packages, and the `server-action-security` checklist for the upload and save actions.

## Testing Decisions

The project owner chose to skip automated tests, so do not add a test runner. Before completion, run typecheck and lint and check these by hand:

- Author Procedures using only a keyboard; reload and confirm everything was saved.
- Compare preview and PDF in English and Hindi, with and without pictures, across page breaks, and in greyscale.
- Convert drafts containing numbered lists, typed numbers, plain paragraphs and over-long text. Compare the text before and after.
- Confirm that a Ready legacy document cannot export until reviewed.
- Re-export a legacy Released Version and confirm that its procedure text and layout are unchanged.
- Replace a picture in a new version and confirm that the earlier version's snapshot still resolves the original.
- Try unsupported, oversized and disguised files, and another user's picture.
- Measure export time for a document with many pictures.

## Out of Scope

- AI-written Steps or AI-generated pictures
- A labelled parts diagram with callouts (planned follow-up)
- Video, animation or QR codes
- Translation of author-written text
- Structured Steps in other Sections
- Automated tests

## Further Notes

- Without automated tests, draft conversion is the highest-risk part, because it handles safety content. The required author review is the main safeguard.
- The compliance rules are product guidance and still need the regulatory sign-off already noted in the requirements.

## Comments

- 2026-12-28: All three stages implemented. The end-to-end checks that need sign-in, Cloudinary and a real document are still to be done by hand.

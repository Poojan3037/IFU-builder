# Smart IFU Builder — Product Requirements & Workflow

> **Status:** Source of truth for v1 (MVP) · **Market:** India only · **Last updated:** 04-10-2026
> **Origin:** Derived from `docs/IFU Builder Visual Wireframes 1.docx` (8 screens), adapted from the EU/FDA framing in the wireframes to the Indian regulatory framework (CDSCO / Medical Devices Rules, 2017).

> ⚠️ **Regulatory disclaimer.** The regulatory mappings in this document (classification, licence types, labelling rules) are **product assumptions** written to guide engineering. Items tagged **`[verify]`** must be validated by a qualified Indian regulatory-affairs professional before launch. The app helps users draft IFUs; it does **not** certify compliance, and the UI must say so.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Regulatory Context (India)](#2-regulatory-context-india)
3. [Glossary](#3-glossary)
4. [Users, Roles & Permissions](#4-users-roles--permissions)
5. [End-to-End Workflow](#5-end-to-end-workflow)
6. [Screen-by-Screen Functional Requirements](#6-screen-by-screen-functional-requirements)
7. [IFU Section Catalogue & Applicability Rules](#7-ifu-section-catalogue--applicability-rules)
8. [Compliance Rule Catalogue](#8-compliance-rule-catalogue)
9. [Data Model (Conceptual)](#9-data-model-conceptual)
10. [Architecture & Code Organisation](#10-architecture--code-organisation)
11. [Non-Functional Requirements](#11-non-functional-requirements)
12. [Open Decisions & Packages Needing Approval](#12-open-decisions--packages-needing-approval)
13. [Release Phases](#13-release-phases)
14. [Traceability Matrix](#14-traceability-matrix)
15. [Changes from the Original Wireframes](#15-changes-from-the-original-wireframes)

---

## 1. Overview

### 1.1 Problem
Indian medical-device manufacturers and importers must ship every device with labelling and Instructions for Use (IFU) that meet the **Medical Devices Rules, 2017 (MDR 2017)** set by the **CDSCO**. Small and mid-size companies usually write IFUs by hand in Word, get the required sections wrong, leave out mandatory statements (licence numbers, sterility, single-use warnings), and spend days on formatting.

### 1.2 Product vision
> *"Create compliant device instructions in minutes, not days."*

Smart IFU Builder is a guided, form-based web app that:
1. Asks simple questions about the device.
2. Works out which IFU sections and warnings apply under Indian rules.
3. Lets the user write each section with inline compliance tips.
4. Checks the document automatically for missing or weak content.
5. Shows a paginated A4 preview and exports a finished PDF.

### 1.3 Target users
| Persona | Description |
|---|---|
| **Regulatory Affairs (RA) executive** | Works at an Indian MedTech start-up or MSME. Owns IFU/labelling. Main user. |
| **Founder / QA manager** | At a small company with no dedicated RA staff. Needs hand-holding. |
| **Importer / distributor** | Imports devices into India and must add Indian importer and licence details to the foreign manufacturer's IFU. |

### 1.4 Goals (v1)
- G1: A user can go from sign-up to a downloaded IFU PDF in **under 30 minutes** for a simple device.
- G2: Only applicable sections are shown, and mandatory India-specific content is never silently missed.
- G3: Export is blocked while any **blocking** compliance issue remains open.
- G4: PDF generation takes **under 3 seconds** (p95).

### 1.5 Non-goals (v1)
- Not a CDSCO submission tool. No integration with the **SUGAM** / online medical-device portal.
- No label artwork or carton design, and no barcode/UDI generation.
- No AI-generated content. The compliance engine is rule-based and deterministic.
- No multi-user collaboration or approval workflows (planned for Phase 2).
- No markets outside India.

---

## 2. Regulatory Context (India)

| Topic | v1 assumption | |
|---|---|---|
| **Regulator** | Central Drugs Standard Control Organisation (CDSCO), under the DCGI. State Licensing Authorities handle Class A/B manufacturing. | |
| **Primary law** | Medical Devices Rules, 2017, under the Drugs & Cosmetics Act, 1940. | |
| **Risk classes** | **Class A** (low), **B** (low-moderate), **C** (moderate-high), **D** (high). Classification follows the First Schedule. Non-IVD and IVD devices have separate rule sets. | `[verify]` |
| **Manufacturing licence** | Class A/B: Form **MD-5** (loan licence **MD-6**), from the State Licensing Authority. Class C/D: Form **MD-9** (loan licence **MD-10**), from the Central Licensing Authority. | `[verify]` |
| **Import licence** | Form **MD-15**. | `[verify]` |
| **Registration-only devices** | Some Class A devices (non-sterile, non-measuring) may only need registration on the portal, not a licence. The app must allow "Registration number" in place of a licence number. | `[verify]` |
| **Labelling** | MDR 2017, Chapter VI (Rules 44–46): device name, manufacturer name and address, licence number, batch/lot, manufacturing date, expiry / shelf life, sterility and method, single-use statement, storage conditions, warnings, importer details for imported devices, "Physician's sample – Not to be sold" where applicable, and UDI (phased). | `[verify]` |
| **Label / IFU language** | English is mandatory. Hindi or regional languages are optional additions. | `[verify]` |
| **Symbols** | IS/ISO 15223-1 (BIS adoption of ISO 15223-1). | |
| **Vigilance** | Materiovigilance Programme of India (MvPI), run by IPC. The IFU should give an adverse-event reporting route. | `[verify]` |
| **Personal data** | Digital Personal Data Protection Act, 2023 (DPDP). Host data in an India region, get clear consent, and support account deletion. | |

**UI disclaimer (mandatory):** a footer on the Compliance Check, Preview and Export screens reads: *"Smart IFU Builder helps you draft IFUs aligned with MDR 2017. It does not replace review by a qualified regulatory professional."*

---

## 3. Glossary

| Term | Meaning |
|---|---|
| **IFU** | Instructions for Use: the user-facing document shipped with a device. |
| **CDSCO** | Central Drugs Standard Control Organisation, India's national regulator. |
| **MDR 2017** | Medical Devices Rules, 2017 (India). |
| **IVD** | In-Vitro Diagnostic medical device. |
| **SaMD** | Software as a Medical Device. |
| **MD-5 / MD-9 / MD-15** | CDSCO licence forms (manufacturing A/B, manufacturing C/D, import). |
| **UDI** | Unique Device Identifier. |
| **MvPI** | Materiovigilance Programme of India. |
| **Section** | One logical part of an IFU, e.g. "Intended Use". |
| **Blocking issue** | A compliance issue that prevents export (shown in red). |
| **Advisory issue** | A suggestion that does not block export (shown in amber). |

---

## 4. Users, Roles & Permissions

### v1
| Role | Capabilities |
|---|---|
| **Anonymous** | View the login/sign-up page. Request a password reset. |
| **User** (authenticated) | Full create/read/update/delete on **their own** IFU documents only. Run compliance checks, preview, export. Manage their profile. |

**Rule (FR-SEC-01):** every Server Action and every data read checks `document.ownerId === session.user.id` on the server. A document that belongs to someone else returns "not found", never "forbidden", so its existence is not revealed.

### Future (Phase 2)
`Organization` with roles **Org Admin** (manage members and company profile), **Editor** (create and edit documents), and **Reviewer** (comment, approve; no editing). The company profile (manufacturer name, address, licence numbers) is entered once and reused across documents.

---

## 5. End-to-End Workflow

### 5.1 User journey

```mermaid
flowchart TD
    A[Landing / Login - S1] -->|Sign up or Log in or Google| B[Dashboard - S2]
    B -->|+ Create New IFU| C[Step 1: Basic Info - S3]
    B -->|Edit draft| R{Resume at last step}
    R --> C
    R --> D
    R --> E
    B -->|View / Export completed| G
    C -->|Continue| D[Step 2: Category & Risk - S4]
    C -->|Save as Draft| B
    D -->|Continue| E[Step 3: Document Sections - S5]
    D -->|Back| C
    D -->|Save as Draft| B
    E -->|All required sections complete| F[Step 4a: Compliance Check - S6]
    E -->|Save & Exit| B
    F -->|Go to this section| E
    F -->|Re-run check| F
    F -->|No blocking issues: Continue to Preview| G[Step 4b: Live Preview - S7]
    G -->|Back to Compliance Check| F
    G -->|Export as PDF| H[Step 4c: Export & Download - S8]
    H -->|Download PDF| H
    H -->|Back to Dashboard| B
```

The wizard stepper shows **4 steps**: `1 Basic Info → 2 Category & Risk → 3 Document Sections → 4 Review & Export`. Step 4 contains Compliance Check, Preview and Export.

### 5.2 Step navigation rules
- **WF-01:** A user can move forward to a step only when every earlier step is valid. Completed earlier steps can be revisited at any time.
- **WF-02:** Changing category, sterile, reusable or risk class in Step 2 **recomputes the applicable section list**. Content in sections that are no longer applicable is **kept but hidden** (never deleted), and the user sees a notice.
- **WF-03:** Editing anything after a successful compliance run marks that run **stale**. Preview and Export then require a re-run.
- **WF-04:** "Edit" on a draft opens the furthest step the user reached (`lastStep`).

### 5.3 Document status lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Create
    DRAFT --> READY: Compliance check passes (no blocking issues)
    READY --> DRAFT: Any edit
    READY --> COMPLETED: First PDF exported
    COMPLETED --> COMPLETED: Re-export (same version)
    COMPLETED --> DRAFT: "Edit" creates new version (v1.0 to v1.1)
    DRAFT --> [*]: Delete
```

| Status | Dashboard badge | Allowed actions |
|---|---|---|
| `DRAFT` | ● Draft (amber) | Edit, Delete |
| `READY` | ● Ready to export (blue) | Edit, Preview, Export, Delete |
| `COMPLETED` | ✓ Completed (green) | View, Export, New version, Duplicate |

- **WF-05:** Editing a `COMPLETED` document never changes the exported version. It creates a `DocumentVersion` snapshot and bumps the minor version (`v1.0` becomes `v1.1`; the user may override).

---

## 6. Screen-by-Screen Functional Requirements

Every requirement has an ID. Acceptance criteria (AC) are written as testable statements.

### Global layout (all authenticated screens)
- **FR-GLB-01:** Header shows the logo "Smart IFU Builder" (links to Dashboard), a language chip (`EN`, display-only in v1), and a user avatar with initials and a menu (Profile, Log out).
- **FR-GLB-02:** Unauthenticated access to any `(dashboard)` route redirects to `/login?next=<path>`.
- **FR-GLB-03:** Dates are shown as `DD-MM-YYYY` (or relative, e.g. "2 days ago", on the dashboard). Times use **IST (Asia/Kolkata)**.
- **FR-GLB-04:** Every mutating action shows loading state and success/error toasts. Server errors are shown in plain language.

---

### S1 — Log In / Sign Up  (`/login`, `/signup`, `/forgot-password`, `/reset-password`)

**Purpose:** Welcome screen that explains the product in one line and gets the user in quickly.

**Layout:** split screen. **Left:** brand panel with the headline *"Create compliant device instructions in minutes, not days."*, a sub-line, and 3 feature bullets (built-in regulatory guidance, auto-checks for missing sections, one-click PDF export). **Right:** Log In / Sign Up tab switcher and form.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-AUTH-01 | Email + password login | Valid credentials go to `/dashboard` (or `next`). Invalid credentials show a generic "Email or password is incorrect" message. |
| FR-AUTH-02 | Sign up with full name, email, password, company name (optional), and consent checkbox for Terms & Privacy Policy (DPDP) | Password must be at least 8 characters with 1 letter and 1 number. Duplicate email shows a generic error. Account is created and a verification email is sent. |
| FR-AUTH-03 | Email verification | Unverified users can log in but see a banner, and **cannot export** until verified. |
| FR-AUTH-04 | "Continue with Google" (OAuth via Better Auth) | Creates or links the account and lands on the Dashboard. |
| FR-AUTH-05 | "Remember me" | Checked: 30-day session. Unchecked: session cookie only. |
| FR-AUTH-06 | Forgot / reset password | Always responds "If an account exists, we've emailed a link." The reset link expires in 1 hour and is single-use. |
| FR-AUTH-07 | Rate limiting | At most 5 failed logins per email+IP in 15 minutes, then a temporary lockout message. |
| FR-AUTH-08 | Log out | Clears the session and returns to `/login`. |

**Validation:** one zod schema per form in `features/auth/schema.ts`, shared between client and server.

---

### S2 — Dashboard: My IFU Documents  (`/dashboard`)

**Purpose:** Home screen. Lists every document the user has started or finished, with quick stats.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-DASH-01 | Page title "My IFU Documents" with sub-title and a primary **"+ Create New IFU"** button | Clicking creates an empty `DRAFT` and opens Step 1 (`/ifu/[id]/basic-info`). |
| FR-DASH-02 | 3 stat cards: **Total documents**, **Drafts in progress** (`DRAFT` + `READY`), **Completed & exported** | Counts match the user's own documents only. |
| FR-DASH-03 | Search box | Case-insensitive match on device name, model number and manufacturer. Debounced (300 ms). State lives in the URL (`?q=`). |
| FR-DASH-04 | Filters: **Status** (All / Draft / Ready / Completed) and **Risk Class** (All / A / B / C / D) | Filters combine with search. State lives in the URL. |
| FR-DASH-05 | Table columns: Device (category icon, name, "Model X"), Category, Risk Class (badge; C/D red-tinted), Status (badge), Last edited (relative), Actions | Default sort: last edited, newest first. |
| FR-DASH-06 | Row actions by status (see §5.3): **Edit** for drafts; **View** + **Export** for completed | View opens Live Preview read-only. Export opens S8. |
| FR-DASH-07 | Overflow menu per row: Duplicate, Delete (with confirmation dialog) | Delete is a soft delete (`deletedAt`). Documents can be restored for 30 days (admin only in v1). |
| FR-DASH-08 | Pagination | 20 rows per page, server-side. |
| FR-DASH-09 | Empty state | First-time user sees an illustration, "Create your first IFU" button, and a 3-step explainer. No search results shows "No documents match" with a "Clear filters" button. |

**Data:** fetched in a Server Component with `select` limited to the columns shown.

---

### S3 — Step 1: Basic Device Information  (`/ifu/[id]/basic-info`)

**Purpose:** Device and manufacturer details that appear on the cover and identification sections of the IFU.

**Title:** "Tell us about the device" · *"This information appears on the cover of your IFU document."*

| Field | Type | Required | Rules |
|---|---|---|---|
| Device name | text | ✅ | 2–120 characters |
| Brand / trade name | text | — | max 120 |
| Model / catalogue number | text | — | max 60 |
| **Manufacturer type** | segmented: **Indian manufacturer** / **Importer** | ✅ | Replaces the wireframe's EU/FDA region picker. Helper: *"This decides which licence details we'll check your document against."* |
| Manufacturer name | text | ✅ | Legal entity name |
| Manufacturer address | textarea + State dropdown (Indian states/UTs) + PIN code | ✅ | PIN is 6 digits (`^[1-9][0-9]{5}$`). If Importer: foreign address, free-form, plus a country field. |
| **Licence type** | select: Manufacturing licence / Loan licence / Import licence / Registration (Class A exempt) | ✅ | Options filtered by manufacturer type. |
| **Licence / registration number** | text | ✅* | *May be left empty while drafting. Becomes a **blocking** compliance issue if empty at check time. |
| Importer name & address | text + textarea + State + PIN | ✅ if Importer | Indian address |
| Customer care contact | phone (+91) and/or email | ✅ | Indian mobile/landline format, or a valid email |
| Document version | text | ✅ | Default `v1.0`. Pattern `^v\d+\.\d+$` |
| Date of issue | date picker | ✅ | Default today (IST). Shown as DD-MM-YYYY. |
| Brief description | textarea | — | max 500. Pre-fills the "Device Description" section if that section is empty. |

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-S1-01 | Stepper shows step 1 active, others pending | — |
| FR-S1-02 | **Save as Draft** saves partial data, skipping required-field validation except basic formats, and returns to the Dashboard | Toast "Draft saved". |
| FR-S1-03 | **Continue** runs full validation, saves, and goes to Step 2 | Inline errors under fields. Focus moves to the first error. |
| FR-S1-04 | **← Back to Dashboard** | If there are unsaved changes, a confirm dialog offers "Save draft / Discard / Cancel". |
| FR-S1-05 | Autosave | Debounced (2 s) save of dirty fields. "Saved · just now" indicator. |
| FR-S1-06 | Licence type and manufacturer type stay consistent | Choosing Importer forces Licence type to Import licence (MD-15). The Licence number label updates. |

---

### S4 — Step 2: Category & Risk Class  (`/ifu/[id]/category-risk`)

**Purpose:** Classify the device so only the relevant sections and warnings are shown.

**Title:** "What kind of device is this?" · *"We'll use this to show you only the sections and warnings that apply."*

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-S2-01 | **Device category** cards (single select, required): **In-Vitro Diagnostic (IVD)**, **Implant**, **Reusable instrument**, **Single-use**, **Software (SaMD)**, **Other** | Selected card is highlighted. Keyboard accessible (radio group). |
| FR-S2-02 | Quick questions (Yes/No toggles, required): **"Is the device supplied sterile?"** and **"Does it need to be cleaned/reprocessed and reused?"** | Sensible defaults pre-selected by category (Single-use: reusable = No; Reusable instrument: reusable = Yes). The user can change them. |
| FR-S2-03 | Extra conditional questions: *"Is it an active (powered) device?"*, *"Does it have a measuring function?"*, *"Is it intended for lay/home users?"* | Shown for all categories except SaMD (only lay-user is shown). Each feeds the applicability and compliance rules. |
| FR-S2-04 | **Risk classification** segmented control (required): **Class A / Class B / Class C / Class D** | — |
| FR-S2-05 | **Risk Class Helper** link opens a side sheet with a short decision-tree questionnaire based on the CDSCO First Schedule rules (separate trees for IVD and non-IVD) `[verify]` | Ends with a *suggested* class, the rule reference, and "Apply suggestion". Always shows: *"Confirm against your CDSCO classification / licence."* |
| FR-S2-06 | Live **"Based on your answers, we'll include:"** panel (green) | Updates instantly, on the client, using the shared applicability rules (§7). Lists added sections and extra warnings in plain language. |
| FR-S2-07 | Consistency warnings | E.g. Category = Single-use with Reusable = Yes shows an inline amber warning. Class A with Sterile = Yes shows a note that a licence (not just registration) may be needed `[verify]`. |
| FR-S2-08 | Back / Save as Draft / Continue | Same behaviour as S3. Continue requires category, both core toggles and risk class. |
| FR-S2-09 | Changing answers after sections have content | Follows WF-02 (hidden, not deleted). A notice lists the affected sections. |

---

### S5 — Step 3: Writing the Document Sections  (`/ifu/[id]/sections/[sectionKey]`)

**Purpose:** The main writing screen. Only applicable sections appear.

**Layout:** top bar with "*<Device name>* — Document Sections" and a progress bar ("5 of 8 sections complete"). **Left:** section list. **Right:** editor for the selected section.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-S3-01 | Left nav lists applicable sections in canonical order (§7) | Each item shows its state: ✓ complete (green), current (highlighted with number), not started (empty circle). A red dot marks **required** sections that are not complete. |
| FR-S3-02 | Section header: title + one-line plain-language description | From the section catalogue. |
| FR-S3-03 | Each section has one or more **fields**, each a rich-text editor (Bold, Italic, Underline, Bulleted/Numbered list). Example: "Indications & Contraindications" has two fields, *Indications for use* and *Contraindications*. | Placeholder text guides the user (e.g. *"If none are known, write 'None known' explicitly."*). |
| FR-S3-04 | **Compliance tip** box (blue) under the editor | Context-specific tip from the catalogue (e.g. citing MDR 2017 labelling or MvPI). |
| FR-S3-05 | **Structured fields** where needed: Storage (temperature min/max °C, humidity %, light-sensitive toggle), Sterilisation (method: EO / Gamma / Steam / E-beam / Other), Shelf life (months) | Structured values render into the IFU text automatically and feed compliance rules. |
| FR-S3-06 | **Mark Complete & Continue** | Validates minimum content (not empty, minimum length per field). Marks the section complete and opens the next incomplete section. On the last one, goes to Compliance Check. |
| FR-S3-07 | **← Previous Section** and **Save & Exit** (to Dashboard) | Content saves on every navigation. |
| FR-S3-08 | Autosave every 2 s while typing, plus on blur | Indicator "Saved". No data loss on refresh. |
| FR-S3-09 | Editing a completed section | Stays complete unless emptied. Marks any existing compliance run stale (WF-03). |
| FR-S3-10 | "Go to Compliance Check" button | Enabled once every **required** section is marked complete. |
| FR-S3-11 | Character limits | 10,000 characters per field. Content is sanitised server-side (allow-listed marks only). |

---

### S6 — Compliance Check  (`/ifu/[id]/compliance`)

**Purpose:** Check the document before export. Explain every problem in plain language and link straight to the fix.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-CMP-01 | Runs automatically on entry (and on **Re-run Check**). Executed **server-side** by the rule engine (§8) | Results are stored as a `ComplianceRun`. Takes under 1 s. |
| FR-CMP-02 | Sub-title states the context: *"We reviewed your document against MDR 2017 labelling requirements for Class C implant devices."* | Uses actual category and class. |
| FR-CMP-03 | Summary banner: "*N* issues need your attention · *X* of *Y* sections are complete and look good". Green "All checks passed" variant when there are none. | — |
| FR-CMP-04 | Issue cards: **Blocking** (red "!") and **Advisory** (amber "!"), each with title, plain-language explanation and **"Go to this section →"** | The deep link opens S5 on that section, with the relevant field focused. Blocking issues are listed first. |
| FR-CMP-05 | **Looks good** list: sections with no issues, with ✓, plus notes such as "— includes required sterile-device warning" | — |
| FR-CMP-06 | **Continue to Preview** is disabled while any blocking issue exists | Tooltip explains why. When there are no blocking issues, status becomes `READY`. |
| FR-CMP-07 | Advisory issues can be **dismissed** with an optional reason | Dismissals are kept for this document version and listed in the audit trail. |
| FR-CMP-08 | **← Back to Editing** goes to S5 (first section with an issue) | — |
| FR-CMP-09 | Disclaimer footer (see §2) | Always visible. |

---

### S7 — Live Preview  (`/ifu/[id]/preview`)

**Purpose:** Show exactly what the finished document will look like before download.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-PRV-01 | Rendered from the **same template** used for the PDF, so the preview is faithful | Same section order, numbering and typography. |
| FR-PRV-02 | Toggle **Document View** (continuous scroll) / **Print Layout** (paginated **A4** pages with margins, header and footer) | — |
| FR-PRV-03 | Page header: company logo (optional upload, later phase; placeholder in v1), "Document v1.0 · Issued DD-MM-YYYY". Page footer: "Page X of Y". | — |
| FR-PRV-04 | Title block: "Instructions for Use", "<Device> — Model <X>", then numbered sections ("1. Device Description", …) | — |
| FR-PRV-05 | Page indicator in the top bar ("Page 1 of 3") updates while scrolling | — |
| FR-PRV-06 | **← Back to Compliance Check** and **Export as PDF** | Export requires a non-stale run with no blocking issues. |
| FR-PRV-07 | Read-only "View" mode for `COMPLETED` documents (from the Dashboard) | Shows the last exported version. |

---

### S8 — Export & Download  (`/ifu/[id]/export`)

**Purpose:** A few on/off choices, then one tap to generate the final PDF.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-EXP-01 | **File name** pre-filled as `<Device_Name>_IFU_v<version>.pdf` (spaces become `_`, unsafe characters removed) | Editable. `.pdf` is enforced. Max 100 characters. |
| FR-EXP-02 | **Language**: "English (default)" | The only option in v1. Hindi is Phase 2. |
| FR-EXP-03 | Toggle **Include cover page**: title page with device, manufacturer, licence number, version and date | Default off. |
| FR-EXP-04 | Toggle **Include symbol glossary**: explains the IS/ISO 15223-1 symbols used (auto-selected from the device attributes, e.g. Sterile-EO, Do not reuse, Use-by, Batch code, Manufacturer, Temperature limit) | Default on. |
| FR-EXP-05 | Toggle **Add "DRAFT" watermark** | Default off. Forced **on** if the user's email is unverified. |
| FR-EXP-06 | **Generate PDF**: server-side generation, stored in object storage, and an `ExportRecord` is created | p95 under 3 s. Success panel shows "Your document is ready · Generated in 2.1 seconds". |
| FR-EXP-07 | **Download PDF** uses a short-lived signed URL (5 min) or streams through a route handler with an ownership check | — |
| FR-EXP-08 | First successful export without watermark sets status to `COMPLETED` | — |
| FR-EXP-09 | Export history list (version, date, options, re-download) | Last 10 exports. |
| FR-EXP-10 | **← Back to Dashboard** | — |

**PDF content requirements:** A4, embedded fonts, selectable text (not an image), PDF metadata (title, author = manufacturer), page numbers, the version and date of issue on every page.

---

## 7. IFU Section Catalogue & Applicability Rules

The same rule definitions are used on the client (S4 live panel, S5 nav) and the server (compliance, PDF). Rules live in `src/features/ifu-wizard/rules/applicability.ts` as pure functions.

| # | Section key | Title | Required when | Fields / notes |
|---|---|---|---|---|
| 1 | `device_description` | Device Description | Always | Description, components/accessories, materials |
| 2 | `intended_use` | Intended Use / Intended Purpose | Always | Intended use, intended user, intended patient population |
| 3 | `indications_contraindications` | Indications & Contraindications | Always (IVD: "Intended use & limitations") | Indications, Contraindications ("None known" if none) |
| 4 | `warnings_precautions` | Warnings & Precautions | Always | Warnings, Precautions, Residual risks. Extra prompts for Class C/D. |
| 5 | `instructions_for_use` | Instructions for Use (Directions) | Always | Preparation, step-by-step use, after use |
| 6 | `sterilisation` | Sterilisation Information | `sterile = true` | Method (EO/Gamma/Steam/…), "Do not use if package is damaged", "Do not resterilise" (single-use) |
| 7 | `reprocessing` | Cleaning, Disinfection & Reprocessing | `reusable = true` | Cleaning agents, method, number of reuse cycles, inspection |
| 8 | `maintenance` | Maintenance & Servicing | `active = true` or `reusable = true` | Service intervals, calibration (if measuring) |
| 9 | `implant_card` | Implant Card & Patient Information | `category = IMPLANT` | Patient information, implant card details, MRI safety |
| 10 | `ivd_performance` | Performance Characteristics & Specimen | `category = IVD` | Specimen type/handling, analytical performance, interpretation of results, QC |
| 11 | `software_info` | Software Information | `category = SAMD` | Version, system requirements, cybersecurity notes, installation |
| 12 | `storage` | Storage & Handling Conditions | Always | Structured: temperature, humidity, light. Shelf life (months). |
| 13 | `disposal` | Disposal Instructions | Always | Reference to the Bio-Medical Waste Management Rules, 2016 and E-Waste Rules (active devices) `[verify]` |
| 14 | `manufacturer_licence` | Manufacturer, Importer & Licence Details | Always (auto-generated from Step 1, read-only preview) | Manufacturer, importer (if any), licence number, customer care |
| 15 | `vigilance` | Adverse Event Reporting | Always | Company contact plus the MvPI reporting route (pre-filled template text) `[verify]` |
| 16 | `symbols` | Symbols Glossary | Export option | Auto-generated, not edited by the user |

**Extra warning prompts** (added as checklist items inside `warnings_precautions`):
- `sterile`: "Sterile unless package is opened or damaged", sterilisation method statement.
- `single-use` (`reusable = false` and category ≠ SaMD): "For single use only. Do not reuse." plus the risks of reuse.
- `riskClass ∈ {C, D}`: residual-risk statement, "To be used only by/under supervision of a qualified healthcare professional" (unless lay use).
- `implant`: MRI safety statement, expected lifetime.
- `layUser`: plain-language reading level, "Keep out of reach of children" where relevant.
- `measuring`: accuracy and calibration statement.

---

## 8. Compliance Rule Catalogue

### 8.1 Rule shape

```ts
type Severity = "BLOCKING" | "ADVISORY";

interface ComplianceRule {
  id: string;                          // e.g. "IN-LBL-003"
  severity: Severity;
  appliesWhen: (doc: IfuDocumentSnapshot) => boolean;
  check: (doc: IfuDocumentSnapshot) => boolean; // true = pass
  title: string;                       // "Storage Conditions section is empty"
  message: string;                     // plain-language explanation and fix
  sectionKey: SectionKey;              // deep-link target
  fieldKey?: string;
  reference?: string;                  // "MDR 2017, Rule 44 [verify]"
}
```

The engine is a pure, synchronous function: `runCompliance(snapshot) → ComplianceIssue[]`. It is unit-tested per rule and lives in `src/server/services/compliance/`. New rules are added as data, without changing the engine.

### 8.2 Initial rule set (v1)

| ID | Severity | Applies when | Check | Section |
|---|---|---|---|---|
| IN-GEN-001 | BLOCKING | Required section applicable | Section is not empty and marked complete | (each) |
| IN-GEN-002 | ADVISORY | Any rich-text field | Above minimum meaningful length (e.g. 40 characters) | (each) |
| IN-LBL-001 | BLOCKING | Always | Device name and manufacturer name and address present | manufacturer_licence |
| IN-LBL-002 | BLOCKING | Licence type ≠ Registration | Licence number present | manufacturer_licence |
| IN-LBL-003 | ADVISORY | Licence number present | Matches the expected format for the licence type `[verify]` | manufacturer_licence |
| IN-LBL-004 | BLOCKING | Importer | Importer name, Indian address and import licence (MD-15) present | manufacturer_licence |
| IN-LBL-005 | BLOCKING | Always | Storage temperature range or "Store at room temperature" statement present | storage |
| IN-LBL-006 | BLOCKING | Always | Shelf life / expiry information provided (or "Not applicable" with reason for non-expiring devices) | storage |
| IN-LBL-007 | BLOCKING | Always | Customer care contact present | manufacturer_licence |
| IN-STR-001 | BLOCKING | sterile | Sterilisation method specified | sterilisation |
| IN-STR-002 | BLOCKING | sterile | Warning "do not use if package damaged/opened" present | warnings_precautions |
| IN-SU-001 | BLOCKING | single-use | "Single use / Do not reuse" statement present | warnings_precautions |
| IN-RU-001 | BLOCKING | reusable | Reprocessing method and validated number of cycles stated | reprocessing |
| IN-CI-001 | BLOCKING | Always | Contraindications not blank (explicit "None known" accepted) | indications_contraindications |
| IN-CD-001 | ADVISORY | Class C/D | Residual risks described | warnings_precautions |
| IN-IMP-001 | BLOCKING | implant | Implant card / patient information complete; MRI safety stated | implant_card |
| IN-IVD-001 | BLOCKING | IVD | Specimen type and interpretation of results provided | ivd_performance |
| IN-VIG-001 | ADVISORY | Always | Adverse-event reporting route (company + MvPI) present | vigilance |
| IN-DSP-001 | ADVISORY | implant or active | Disposal references applicable waste rules | disposal |
| IN-LAY-001 | ADVISORY | layUser | Sentences average under 25 words (readability heuristic) | (each) |

Text checks ("statement present") use keyword/phrase matching against a maintained phrase list per rule, plus the structured fields. They are deliberately simple and explainable.

---

## 9. Data Model (Conceptual)

> The final Prisma schema is written through the `prisma-schema-change` skill. Names here are indicative.

```
User (Better Auth)        id, name, email, emailVerified, image, companyName, createdAt
Session / Account / Verification   (Better Auth managed)

IfuDocument
  id, ownerId → User
  status            DocumentStatus  (DRAFT | READY | COMPLETED)
  lastStep          WizardStep      (BASIC_INFO | CATEGORY_RISK | SECTIONS | REVIEW)
  version           String          ("v1.0")
  issueDate         DateTime
  // Step 1
  deviceName, brandName?, modelNumber?, description?
  manufacturerType  ManufacturerType (INDIAN_MANUFACTURER | IMPORTER)
  manufacturerName, manufacturerAddress, manufacturerState?, manufacturerPin?, manufacturerCountry
  licenceType       LicenceType (MANUFACTURING | LOAN | IMPORT | REGISTRATION)
  licenceNumber?
  importerName?, importerAddress?, importerState?, importerPin?
  customerCarePhone?, customerCareEmail?
  // Step 2
  category          DeviceCategory (IVD | IMPLANT | REUSABLE | SINGLE_USE | SAMD | OTHER)
  isSterile, isReusable, isActive, hasMeasuringFn, isLayUser   Boolean?
  riskClass         RiskClass (A | B | C | D)
  createdAt, updatedAt, deletedAt?
  @@index([ownerId, updatedAt])

IfuSection
  id, documentId → IfuDocument
  key               SectionKey (enum, §7)
  fields            Json      // { [fieldKey]: RichTextJSON | structured value }
  isComplete        Boolean
  updatedAt
  @@unique([documentId, key])

ComplianceRun
  id, documentId, createdAt, isStale Boolean, blockingCount, advisoryCount
ComplianceIssue
  id, runId, ruleId, severity, sectionKey, fieldKey?, title, message, dismissedAt?, dismissReason?

ExportRecord
  id, documentId, version, fileName, storageKey, options Json
  (coverPage, symbolGlossary, watermark, language), durationMs, createdAt, createdById

DocumentVersion
  id, documentId, version, snapshot Json, createdAt     // immutable snapshot at export / new version

AuditEvent
  id, documentId?, userId, action (CREATED | UPDATED | CHECK_RUN | ISSUE_DISMISSED | EXPORTED | DELETED), meta Json, createdAt
```

---

## 10. Architecture & Code Organisation

Follows `CLAUDE.md` conventions: Server Components by default, Server Actions for mutations, container/presentational split, a 300-line file limit, and zod schemas shared between client and server.

### 10.1 Routes

```
src/app/
  (auth)/
    login/page.tsx            S1
    signup/page.tsx           S1
    forgot-password/page.tsx
    reset-password/page.tsx
  (dashboard)/
    layout.tsx                header, auth guard
    dashboard/page.tsx        S2
    ifu/[id]/
      layout.tsx              stepper and ownership guard
      basic-info/page.tsx     S3
      category-risk/page.tsx  S4
      sections/[sectionKey]/page.tsx   S5
      compliance/page.tsx     S6
      preview/page.tsx        S7
      export/page.tsx         S8
  api/
    auth/[...all]/route.ts    Better Auth handler
    exports/[exportId]/download/route.ts   ownership-checked PDF stream
```

### 10.2 Features

```
src/features/
  auth/          schema.ts, actions.ts, components/
  dashboard/     components/ (StatsCards, DocumentsTable, Filters), queries.ts
  ifu-wizard/    schema.ts (basicInfo, categoryRisk), actions.ts, rules/applicability.ts,
                 components/ (Stepper, BasicInfoForm, CategoryRiskForm, RiskClassHelper, IncludesPanel)
  sections/      schema.ts, actions.ts, catalogue.ts, components/ (SectionNav, SectionEditor, ComplianceTip)
  compliance/    actions.ts (runCheck, dismissIssue), components/ (IssueCard, Summary)
  preview/       components/ (DocumentRenderer, PrintLayout)
  export/        schema.ts, actions.ts, components/ (ExportOptions, ReadyPanel)
src/server/services/
  compliance/    engine.ts, rules/*.ts, phrases.ts   (+ unit tests)
  pdf/           template, generate.ts
  documents/     ownership guard (getOwnedDocumentOrThrow), versioning
  storage/       object-storage adapter
src/lib/         auth.ts, prisma.ts, utils.ts, dates.ts (IST/DD-MM-YYYY)
```

### 10.3 Server Action contract
- Input is validated with the feature's zod schema before any Prisma call.
- Session is re-checked, and document ownership is checked through `getOwnedDocumentOrThrow`.
- Returns `{ success: true, data } | { success: false, error: { code, message, fieldErrors? } }`. Errors are never thrown across the boundary.
- Every mutation writes an `AuditEvent`.

---

## 11. Non-Functional Requirements

| Area | Requirement |
|---|---|
| **Security** | NFR-SEC-01: Server-side auth and ownership check on every read and mutation. NFR-SEC-02: rich-text content is sanitised against an allow-list before storage and render. NFR-SEC-03: auth rate limiting (FR-AUTH-07). NFR-SEC-04: signed, short-lived download URLs. NFR-SEC-05: secrets only in environment variables, never in client bundles. NFR-SEC-06: CSRF protection through Server Actions and Better Auth defaults. |
| **Privacy / DPDP** | NFR-PRV-01: database and file storage hosted in an **India region** (e.g. Mumbai/Hyderabad). NFR-PRV-02: explicit consent at sign-up, with Privacy Policy link. NFR-PRV-03: user can delete their account and data (hard delete within 30 days). NFR-PRV-04: data export on request. |
| **Performance** | Dashboard TTFB under 500 ms (p95). Interactive in under 2 s on 4G. Autosave round-trip under 300 ms. Compliance run under 1 s. PDF generation under 3 s (p95, ≤ 20 pages). |
| **Reliability** | Autosave means no more than 2 s of typing is ever lost. Daily database backups kept 30 days. Exports are immutable once created. |
| **Accessibility** | WCAG 2.1 AA: keyboard navigation for cards, toggles and stepper; visible focus; colour is never the only signal (icons and text on red/amber/green); ARIA live region for the "includes" panel and save status. |
| **Responsiveness** | Desktop first (≥ 1280 px as designed). Fully usable on tablets (≥ 768 px). Mobile (≥ 360 px): dashboard and preview readable; the section editor collapses its nav into a drawer. |
| **Localisation** | Strings go through an i18n layer from day one (English only in v1) so Hindi can be added in Phase 2. Number and date formatting use the `en-IN` locale. |
| **Auditability** | Every create/update/check/export/delete is recorded in `AuditEvent` with user and timestamp (IST shown, UTC stored). |
| **Observability** | Structured server logs. Error tracking. A metric for PDF generation duration. |
| **Browser support** | Latest 2 versions of Chrome, Edge, Firefox and Safari. |

---

## 12. Open Decisions & Packages Needing Approval

Per `CLAUDE.md`, no new npm package is added without approval. These are needed:

| # | Need | Candidates | Notes |
|---|---|---|---|
| D1 | Auth | `better-auth` | Already in the stack. Needs install. |
| D2 | ORM / DB | `prisma`, `@prisma/client`, PostgreSQL (India region) | Already in the stack. Needs install. |
| D3 | Forms | `react-hook-form`, `zod`, `@hookform/resolvers` | Already in the stack. Needs install. |
| D4 | UI | shadcn/ui (via CLI) and its Radix dependencies, `lucide-react` | Already in the stack. |
| D5 | Rich-text editor | **Tiptap** (`@tiptap/react`, starter-kit) vs Lexical | Recommendation: Tiptap (JSON output is easy to render to PDF). |
| D6 | PDF generation | **`@react-pdf/renderer`** vs headless Chromium (Puppeteer/Playwright) | Recommendation: `@react-pdf/renderer`. Fast, serverless-friendly, meets the 3 s target. Preview reuses the same layout primitives. |
| D7 | HTML sanitisation | `sanitize-html` / `isomorphic-dompurify` | For rich-text content. |
| D8 | File storage | S3-compatible storage in an India region (AWS `ap-south-1`, or Cloudflare R2 with jurisdiction settings) | DPDP residency. |
| D9 | Email (verification/reset) | Resend / AWS SES (`ap-south-1`) / SMTP | — |
| D10 | Testing | Vitest (rule engine and schemas), Playwright (E2E happy path) | — |
| D11 | Rate limiting | Better Auth built-in vs Upstash Ratelimit | — |

**Open product questions**
- Q1: Should Hindi IFU output be in MVP, given that some state authorities/customers expect it? (Current answer: Phase 2.)
- Q2: Should the company profile (manufacturer and licence details) be reusable across documents in v1, or only in Phase 2 with organizations?
- Q3: Final list of IS/ISO 15223-1 symbols to bundle, plus symbol image licensing.
- Q4: Regulatory consultant to sign off every `[verify]` item.

---

## 13. Release Phases

### Phase 1: MVP (this document)
- Basic end-to-end flow: S1 auth (login, signup, Google, rate limiting), S2 dashboard, S3 basic info, S4 category & risk, S5 sections, S6 compliance check, S7 on-screen preview. English only, individual users.
- Rule-based applicability and compliance engine.
- Audit trail, loading/error states.

**Suggested build order**
1. Foundation: install approved packages, Prisma + Postgres, Better Auth, app shell/header, `dates.ts`, i18n scaffold.
2. S1 Auth, then S2 Dashboard (list, stats, search, filters).
3. Wizard shell (stepper, ownership guard, autosave), then S3, then S4 with the applicability rules.
4. S5 section catalogue, editor, structured fields.
5. Compliance engine (pure, unit-tested), then S6.
6. S7 on-screen Preview, audit trail, empty/error states.

### Phase 2: Advanced
- PDF generation and S8 Export (A4, cover page, symbol glossary, watermark, storage, signed download, export history).
- Language change: Hindi (and selected regional language) UI and IFU output, with a language switcher.
- Email verification and forgot/reset password (needs an email provider).
- Dismissible advisory issues, Risk Class Helper, versioning on edit-after-export, duplicate.
- Accessibility and responsive passes, DPDP account deletion and data export.
- Playwright E2E, `security-reviewer` and `pr-review-checklist` passes, regulatory sign-off.

### Phase 3: More advanced
- Organizations, roles (Admin/Editor/Reviewer), shared company profile, review and approval workflow, comments.
- Version comparison (diff between versions).
- Company logo upload and brand colours on PDF.
- AI writing assistance (draft sections from the device description; advisory issues only, never blocking).
- UDI / barcode generation, label and carton artwork.
- Section template library per device type.
- Exports packaged for CDSCO / SUGAM submissions.

---

## 14. Traceability Matrix

| Wireframe screen | Wireframe actions | Requirement IDs | Feature folder |
|---|---|---|---|
| 1. Log In / Sign Up | Email+password login · Sign Up tab · Continue with Google · Forgot password | FR-AUTH-01…08 | `features/auth` |
| 2. Dashboard | + Create New IFU · Edit draft · View / Export finished · Search / filter | FR-DASH-01…09 | `features/dashboard` |
| 3. Step 1 Basic Info | Device name, manufacturer, model · Region (now **Manufacturer type + licence**) · Description · Continue / Save as Draft | FR-S1-01…06 | `features/ifu-wizard` |
| 4. Step 2 Category & Risk | Category cards · Sterile/reusable toggles · Risk class + Helper · Live green panel | FR-S2-01…09 | `features/ifu-wizard` |
| 5. Step 3 Sections | Section nav · Text editor · Compliance tip · Mark Complete & Continue | FR-S3-01…11 | `features/sections` |
| 6. Compliance Check | Red/amber issue cards · Go to this section · Re-run · Continue to Preview when passing | FR-CMP-01…09 | `features/compliance` |
| 7. Live Preview | Scroll pages · Document View / Print Layout · Back to Compliance · Export as PDF | FR-PRV-01…07 | `features/preview` |
| 8. Export & Download | File name · Cover/glossary/watermark toggles · Generate · Download / Back to dashboard | FR-EXP-01…10 | `features/export` |

---

## 15. Changes from the Original Wireframes

| Wireframe | This spec (India) | Reason |
|---|---|---|
| Region: European Union (MDR) / United States (FDA) / Other | **Manufacturer type** (Indian manufacturer / Importer) + licence type and number | India-only market. Licence details are mandatory on Indian labelling. |
| Risk classes I / IIa / IIb / III | **Class A / B / C / D** | CDSCO classification under MDR 2017. |
| Category "Diagnostic" | **In-Vitro Diagnostic (IVD)** | IVDs have a separate classification and labelling track in India. |
| Date "18 June 2026" | **DD-MM-YYYY**, IST | Indian convention. |
| Symbol glossary "ISO 15223-1" | **IS/ISO 15223-1** | BIS-adopted standard. |
| Statuses Draft / Completed | Draft / **Ready** / Completed | Separates "passed checks" from "exported". |
| Compliance sub-title "rules for Class III implant devices" | "MDR 2017 labelling requirements for Class *X* *category* devices" | Indian framework. |
| — | Added sections: Manufacturer/Importer & Licence Details, Adverse Event Reporting (MvPI), Sterilisation, Reprocessing, IVD Performance, Software Info | Required or expected content under Indian rules. |
| — | Regulatory disclaimer, DPDP consent, data hosted in India | Legal / privacy. |

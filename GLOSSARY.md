# Smart IFU Builder

Helps Indian medical-device manufacturers and importers write the instructions that ship with a device.

## Language

**IFU**:
The complete user-facing document shipped with a device, made up of **Sections**.
_Avoid_: Manual, guide

**Section**:
One numbered, logical part of an **IFU**, such as "Intended Use".
_Avoid_: Chapter, page

**Procedure**:
A named, ordered sequence of **Steps** that accomplishes one task with the device, numbered from 1.
_Avoid_: Directions, method, workflow

**Step**:
One action the device's user performs within a **Procedure**. Unqualified, it never means a screen of the authoring wizard.
_Avoid_: Instruction, point

**Wizard Step**:
One of the four stages an author passes through to build an **IFU**.
_Avoid_: Step

**Expected Result**:
What the device's user should observe once a **Step** has been done correctly.
_Avoid_: Outcome, confirmation

**Step Picture**:
The single optional image that illustrates a **Step**.
_Avoid_: Figure, diagram, attachment

**Step Alert**:
A **Warning** or **Caution** attached to one **Step** and read before its action. It adds to the "Warnings & Precautions" **Section** and never replaces it.
_Avoid_: Note, notice

**Warning**:
A **Step Alert** about something that could injure a person.
_Avoid_: Danger

**Caution**:
A **Step Alert** about something that could damage the device or spoil its result.
_Avoid_: Precaution, warning

**Released Version**:
A version of an **IFU** that has been completed by a final export. Its content, pictures and layout never change.
_Avoid_: Final, published version

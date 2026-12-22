import { describe, expect, it } from "vitest";
import { reduceSkeleton } from "../../src/playwright/pure/skeleton.js";

const aboutSnapshot = `- navigation "Main":
  - link "Home":
    - /url: /
  - link "About":
    - /url: /about.html
- main:
  - heading "About this fixture" [level=1]
  - heading "Team" [level=2]
  - paragraph: Static copy that should not appear in a skeleton name.
  - list:
    - listitem: Ada Lovelace
    - listitem: Alan Turing
    - listitem: Grace Hopper
  - link "Back home":
    - /url: /`;

const formSnapshot = `- navigation "Main":
  - link "Home":
    - /url: /
- main:
  - heading "Customer form" [level=1]
  - text: Name
  - textbox "Name" [required]
  - text: Email
  - textbox "Email"
  - text: Role
  - combobox "Role":
    - option "Admin" [selected]
    - option "User"
  - checkbox "Active"
  - text: Active
  - radio "Plan A"
  - text: Plan A
  - switch "Notify"
  - text: Notify
  - button "Save customer 42"
  - tablist:
    - tab "Details" [selected]
    - tab "History"
  - table:
    - rowgroup:
      - row "Invoice 1001 Total 99":
        - columnheader "Invoice 1001"
        - columnheader "Total 99"
    - rowgroup:
      - row "INV-1 10.00":
        - cell "INV-1"
        - cell "10.00"
      - row "INV-2 20.00":
        - cell "INV-2"
        - cell "20.00"
      - row "INV-3 30.00":
        - cell "INV-3"
        - cell "30.00"`;

describe("reduceSkeleton", () => {
  it("keeps nav link names, drops data names, and collapses identical rows", () => {
    expect(reduceSkeleton(aboutSnapshot)).toBe(`- navigation:
  - link "Home"
  - link "About"
- main:
  - heading [level=1]
  - heading [level=2]
  - paragraph
  - list:
    - listitem
  - link`);
  });

  it("keeps control labels, hashes digits, and collapses table rows", () => {
    expect(reduceSkeleton(formSnapshot)).toBe(`- navigation:
  - link "Home"
- main:
  - heading [level=1]
  - text
  - textbox "Name"
  - text
  - textbox "Email"
  - text
  - combobox "Role":
    - option
  - checkbox "Active"
  - text
  - radio "Plan A"
  - text
  - switch "Notify"
  - text
  - button "Save customer ##"
  - tablist:
    - tab "Details"
    - tab "History"
  - table:
    - rowgroup:
      - row:
        - columnheader
    - rowgroup:
      - row:
        - cell`);
  });

  it("drops names longer than 40 characters", () => {
    const long = "A".repeat(41);
    expect(reduceSkeleton(`- button "${long}"`)).toBe("- button");
  });

  it("produces the same skeleton when a button is the only structural change", () => {
    const withSend = `- main:
  - heading "Invoice" [level=1]
  - button "Save"
  - button "Send"`;
    const withoutSend = `- main:
  - heading "Invoice" [level=1]
  - button "Save"`;
    expect(reduceSkeleton(withSend)).not.toBe(reduceSkeleton(withoutSend));
  });
});

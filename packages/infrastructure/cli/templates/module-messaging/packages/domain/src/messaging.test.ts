import { describe, expect, it } from "vitest";
import {
  documentTotalAmount,
  renderDocumentPublishedEmail,
} from "./messaging.js";

describe("messaging", () => {
  it("escapes HTML in published-document template vars", () => {
    const rendered = renderDocumentPublishedEmail({
      currency: "USD",
      customerId: 'Acme <script>alert(1)</script> & Co',
      number: "DOC-2026-0001",
      total: "39.98",
    });
    expect(rendered.html).toContain("Acme &lt;script&gt;alert(1)&lt;/script&gt; &amp; Co");
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.text).toContain("Acme <script>alert(1)</script> & Co");
    expect(rendered.subject).toBe("Document DOC-2026-0001 published");
  });

  it("sums document totals as money strings", () => {
    expect(
      documentTotalAmount(
        [
          { currency: "USD", total: "39.98" },
          { currency: "USD", total: "0.02" },
        ],
        "USD",
      ),
    ).toBe("40");
    expect(typeof documentTotalAmount([{ currency: "USD", total: "19.99" }], "USD")).toBe(
      "string",
    );
  });
});

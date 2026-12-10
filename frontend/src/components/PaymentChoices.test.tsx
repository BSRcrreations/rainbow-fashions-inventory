import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import PaymentChoices from "./PaymentChoices";

it("offers only Cash and UPI for routine payments", () => {
  const markup = renderToStaticMarkup(<PaymentChoices value="CASH" onChange={() => {}} />);
  expect(markup.match(/<button/g)).toHaveLength(2);
  expect(markup).toContain('aria-pressed="true"');
  expect(markup).not.toContain('BANK');
});
it("labels a retained historical method without relabelling it as cash", () => {
  const markup = renderToStaticMarkup(<PaymentChoices legacy value="CARD" onChange={() => {}} />);
  expect(markup).toContain('Historical method retained: CARD');
  expect(markup.match(/aria-pressed="false"/g)).toHaveLength(2);
});

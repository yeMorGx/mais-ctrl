import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NewYearGate, NewYearPill } from "./NewYearModal";

beforeEach(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers({ now: new Date(2027, 0, 5, 10) });
  window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

const mount = () => {
  const root = createRoot(document.body.appendChild(document.createElement("div"))), state = vi.fn();
  act(() => root.render(<><NewYearPill /><NewYearGate userId="u" hidden={false} onState={state} /></>));
  act(() => { vi.advanceTimersByTime(900); });
  return { state, dialog: () => document.querySelector(".ny-dialog"), pill: () => document.querySelector<HTMLButtonElement>(".ny-pill"), end: () => act(() => root.unmount()) };
};

it("abre sozinho uma vez, e a pílula abre de novo", () => {
  const first = mount();
  expect(first.state).toHaveBeenLastCalledWith("shown");
  expect(first.dialog()).not.toBeNull();
  first.end();
  const second = mount();
  expect(second.state).toHaveBeenLastCalledWith("none");
  expect(second.dialog()).toBeNull();
  act(() => second.pill()!.click());
  expect(second.dialog()).not.toBeNull();
  second.end();
});
it("some em fevereiro", () => {
  vi.setSystemTime(new Date(2027, 1, 1));
  const m = mount();
  expect([m.pill(), m.dialog()]).toEqual([null, null]);
  expect(m.state).toHaveBeenLastCalledWith("none");
  m.end();
});

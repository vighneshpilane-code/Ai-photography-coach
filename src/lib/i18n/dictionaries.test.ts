import { describe, expect, it } from "vitest";
import { DICTIONARIES, getDictionary } from "./dictionaries";

describe("i18n dictionaries", () => {
  it("provides complete English and Hindi dictionaries", () => {
    const en = getDictionary("en");
    const hi = getDictionary("hi");
    expect(en.hero.titleLine1).toBe("See Your Style.");
    expect(hi.hero.titleLine1).toContain("शैली");
    expect(getDictionary("unknown" as "en").hero.titleLine1).toBe("See Your Style.");
    expect(Object.keys(DICTIONARIES.en)).toEqual(Object.keys(DICTIONARIES.hi));
  });
});

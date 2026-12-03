import { describe, expect, it } from "vitest";
import { einrichtungModus, tokenStimmt } from "./einrichtung";

describe("einrichtungModus", () => {
  it("ist in der Entwicklung ohne Token offen", () => {
    expect(einrichtungModus({ produktion: false, token: undefined })).toBe("offen");
  });

  it("ist im Produktivbetrieb ohne Token gesperrt", () => {
    expect(einrichtungModus({ produktion: true, token: undefined })).toBe("gesperrt");
    expect(einrichtungModus({ produktion: true, token: "" })).toBe("gesperrt");
    expect(einrichtungModus({ produktion: true, token: "   " })).toBe("gesperrt");
  });

  it("verlangt den Token, sobald einer gesetzt ist", () => {
    expect(einrichtungModus({ produktion: true, token: "geheim" })).toBe("token");
    expect(einrichtungModus({ produktion: false, token: "geheim" })).toBe("token");
  });
});

describe("tokenStimmt", () => {
  it("akzeptiert nur den exakten Wert", () => {
    expect(tokenStimmt("abc123", "abc123")).toBe(true);
    expect(tokenStimmt("abc124", "abc123")).toBe(false);
    expect(tokenStimmt("", "abc123")).toBe(false);
    expect(tokenStimmt("abc", "abc123")).toBe(false);
  });

  it("ignoriert Leerzeichen am Rand", () => {
    expect(tokenStimmt("  abc123\n", "abc123")).toBe(true);
  });
});

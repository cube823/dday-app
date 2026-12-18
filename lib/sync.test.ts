import { describe, expect, it } from "vitest";
import { decide } from "./sync";

const local = { form: '{"cash":500}', trip: null };
const empty = { form: null, trip: null };
const remote = { form: { cash: 900 }, trip: null };

describe("decide — 로그인 직후 어느 쪽을 기준으로 맞출지", () => {
  it("로그인 중에 고친 게 아직 안 올라갔으면 이 브라우저 것을 올린다", () => {
    expect(decide(local, remote, true)).toBe("push");
  });
  it("서버에 계획이 있으면 서버 것을 내려받는다 (가입 전 입력보다 우선)", () => {
    expect(decide(local, remote, false)).toBe("pull");
    expect(decide(empty, remote, false)).toBe("pull");
  });
  it("서버가 비어 있고 이 브라우저에 입력이 있으면 올린다 (가입할 때 옮기기)", () => {
    expect(decide(local, null, false)).toBe("push");
    expect(decide(local, { form: null, trip: null }, false)).toBe("push");
  });
  it("둘 다 비어 있으면 아무것도 안 한다", () => {
    expect(decide(empty, null, false)).toBe("none");
    expect(decide(empty, null, true)).toBe("none");
  });
});

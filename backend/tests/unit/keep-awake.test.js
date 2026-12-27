const { startKeepAwake, INTERVAL_MS } = require("../../src/shared/utils/keep-awake");

afterEach(() => jest.useRealTimers());

test("pings its own health route on every interval, and survives a failed ping", () => {
  jest.useFakeTimers();
  const fetcher = jest.fn().mockRejectedValue(new Error("offline"));

  const timer = startKeepAwake("https://api.example.test", fetcher);
  jest.advanceTimersByTime(INTERVAL_MS * 2);

  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher).toHaveBeenCalledWith("https://api.example.test/health");
  clearInterval(timer);
});

test("does nothing off Render", () => {
  expect(startKeepAwake("", jest.fn())).toBeNull();
});

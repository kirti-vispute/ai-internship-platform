const request = require("supertest");
const app = require("../../src/app");
const User = require("../../src/modules/authentication/models/User");
const { createUser, createAdmin, createCompanyWithProfile, authHeader } = require("../helpers/factories");

const mockSendMail = jest.fn().mockResolvedValue({});
jest.mock("nodemailer", () => ({ createTransport: () => ({ sendMail: (...args) => mockSendMail(...args) }) }));

describe("POST /api/auth/intern/login", () => {
  test("logs in with correct credentials and returns a token", async () => {
    const user = await createUser({ role: "intern", email: "intern.login@test.com" });
    const res = await request(app)
      .post("/api/auth/intern/login")
      .send({ email: user.email, password: "Password123!" });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("accessToken");
    expect(res.body.data.role).toBe("intern");
  });

  test("rejects wrong password", async () => {
    const user = await createUser({ role: "intern", email: "intern.badpass@test.com" });
    const res = await request(app)
      .post("/api/auth/intern/login")
      .send({ email: user.email, password: "WrongPassword!" });

    expect(res.status).toBe(401);
  });

  test("rejects login for a role the account does not have (company logging in via intern route)", async () => {
    const user = await createUser({ role: "company", email: "company.viaintern@test.com" });
    const res = await request(app)
      .post("/api/auth/intern/login")
      .send({ email: user.email, password: "Password123!" });

    expect(res.status).toBe(401);
  });

  test("rejects login for a disabled/inactive account", async () => {
    const user = await createUser({ role: "intern", email: "intern.disabled@test.com", isActive: false });
    const res = await request(app)
      .post("/api/auth/intern/login")
      .send({ email: user.email, password: "Password123!" });

    expect(res.status).toBe(403);
  });

  test("rejects unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/intern/login")
      .send({ email: "nobody@nowhere.test", password: "Password123!" });

    expect(res.status).toBe(401);
  });
});

describe("POST /api/auth/admin/login", () => {
  test("rejects admin account with no adminRole provisioned", async () => {
    // User.create() runs the model's pre("save") hook, which always defaults
    // adminRole to super_admin for role="admin" — so an unprovisioned record
    // can only exist via a raw update that bypasses that hook (e.g. a bad
    // migration or direct DB edit), which this simulates.
    const user = await createUser({ role: "admin", email: "admin.unprovisioned@test.com" });
    await User.updateOne({ _id: user._id }, { $set: { adminRole: null } });

    const res = await request(app)
      .post("/api/auth/admin/login")
      .send({ email: user.email, password: "Password123!" });

    expect(res.status).toBe(403);
  });

  test("logs in a fully provisioned super_admin", async () => {
    const admin = await createAdmin({ email: "admin.super@test.com" });
    const res = await request(app)
      .post("/api/auth/admin/login")
      .send({ email: admin.email, password: "Password123!" });

    expect(res.status).toBe(200);
    expect(res.body.data.adminRole).toBe("super_admin");
  });
});

describe("one-time codes", () => {
  const send = (path, email) => request(app).post(path).send({ email });
  const signup = (email) =>
    request(app)
      .post("/api/auth/intern/signup")
      .send({ fullName: "New Intern", email, mobile: "9876543210", password: "Password123!" });
  const emailedCode = () => mockSendMail.mock.calls.at(-1)[0].text.match(/code is (\d{6})/)[1];

  afterEach(() => {
    delete process.env.EMAIL_USER;
    delete process.env.EMAIL_PASS;
    process.env.NODE_ENV = "test";
  });

  describe("with mail configured", () => {
    beforeEach(() => {
      mockSendMail.mockClear();
      process.env.EMAIL_USER = "sender@test.local";
      process.env.EMAIL_PASS = "not-a-real-password";
    });

    test("password reset emails the code, never returns it, and answers unknown emails the same", async () => {
      const user = await createUser({ role: "intern", email: "intern.reset@test.com" });
      const answer = (res) => JSON.stringify([res.status, res.body.message, res.body.data]);

      const known = await send("/api/auth/password/send-otp", user.email);
      const unknown = await send("/api/auth/password/send-otp", "nobody@nowhere.test");

      expect(known.status).toBe(200);
      expect(known.body.data).not.toHaveProperty("otp");
      expect(answer(known)).toBe(answer(unknown));
      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail.mock.calls[0][0].to).toBe(user.email);
      expect(JSON.stringify(known.body)).not.toContain(emailedCode());

      const reset = await request(app)
        .post("/api/auth/password/reset")
        .send({ email: user.email, otp: emailedCode(), newPassword: "NewPassword123!" });
      expect(reset.status).toBe(200);
    });

    test("intern signup needs the emailed code", async () => {
      const email = "new.intern@test.com";

      const sent = await send("/api/auth/intern/send-otp", email);
      expect(sent.status).toBe(200);
      expect(sent.body.data).not.toHaveProperty("otp");
      expect(JSON.stringify(sent.body)).not.toContain(emailedCode());
      expect((await signup(email)).status).toBe(400);

      await request(app).post("/api/auth/intern/verify-otp").send({ email, otp: emailedCode() }).expect(200);
      expect((await signup(email)).status).toBe(201);
      expect((await User.findOne({ email })).emailVerified).toBe(true);
    });
  });

  describe("without mail", () => {
    test("intern signup skips the code and records the address as unverified", async () => {
      const email = "nomail.intern@test.com";
      const options = await request(app).get("/api/auth/options");

      expect(options.body.data.emailVerification).toBe(false);
      expect((await signup(email)).status).toBe(201);
      expect((await User.findOne({ email })).emailVerified).toBe(false);
    });

    test("password reset shows the code in development only", async () => {
      const user = await createUser({ role: "intern", email: "intern.nomail@test.com" });

      process.env.NODE_ENV = "production";
      const deployed = await send("/api/auth/password/send-otp", user.email);
      expect(deployed.status).toBe(503);
      expect(deployed.body.data?.otp).toBeUndefined();

      process.env.NODE_ENV = "development";
      const local = await send("/api/auth/password/send-otp", user.email);
      expect(local.body.data.otp).toMatch(/^\d{6}$/);
    });
  });
});

describe("POST /api/auth/company/login", () => {
  // Mirrors the intern-login "success" case above -- the negative paths
  // (wrong password / disabled account / unknown email) all run through the
  // same loginByRole() as intern/admin login, already covered there; this
  // only needs to prove the company-specific response fields are correct.
  // Uses an HR account (not the createCompanyWithProfile default "owner") so
  // companyAccountType and permissions are actually proven to be threaded
  // through, not just left at their default value.
  test("logs in with correct credentials and returns company role, companyAccountType, and permissions", async () => {
    const { user } = await createCompanyWithProfile({
      companyAccountType: "hr",
      user: { email: "company.hr.login@test.com" }
    });
    const res = await request(app)
      .post("/api/auth/company/login")
      .send({ email: user.email, password: "Password123!" });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("accessToken");
    expect(res.body.data.role).toBe("company");
    expect(res.body.data.companyAccountType).toBe("hr");
    expect(res.body.data.permissions).toEqual(expect.arrayContaining(["pipeline:update"]));
  });
});

describe("GET /api/auth/me", () => {
  test("returns the authenticated user with a valid token", async () => {
    const user = await createUser({ role: "intern", email: "intern.me@test.com" });
    const res = await request(app).get("/api/auth/me").set(authHeader(user));

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(user.email);
  });

  test("rejects a request with no Authorization header", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.code || res.body.error?.code).toBeTruthy();
  });

  test("rejects a malformed/invalid token", async () => {
    const res = await request(app).get("/api/auth/me").set({ Authorization: "Bearer not-a-real-token" });
    expect(res.status).toBe(401);
  });

  test("rejects a token for a user that was deleted after issuance", async () => {
    const user = await createUser({ role: "intern", email: "intern.deleted@test.com" });
    const header = authHeader(user);
    user.isDeleted = true;
    await user.save();

    const res = await request(app).get("/api/auth/me").set(header);
    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/auth/theme", () => {
  test("requires authentication", async () => {
    const res = await request(app).patch("/api/auth/theme").send({ themePreference: "ocean" });
    expect(res.status).toBe(401);
  });
});

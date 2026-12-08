require("dotenv").config();
const request = require("supertest");
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
const prisma = require("../db/prisma");
let agent;
let saveRes;
let csrfToken;
const { app, server } = require("../app");

beforeAll(async () => {
  // clear database
  await prisma.task.deleteMany(); // delete all tasks
  await prisma.user.deleteMany(); // delete all users
  agent = request.agent(app);
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
});

// User Registration
describe("register a user ", () => {
  let saveRes = null;

  it("46. it creates the user entry", async () => {
    const newUser = {
      name: "John Deere",
      email: "jdeere@example.com",
      password: "Pa$$word20",
    };

    saveRes = await agent
      .post("/api/users/register")
      .set("X-Recaptcha-Test", process.env.RECAPTCHA_BYPASS)
      .send(newUser);

    expect(saveRes.status).toBe(201);
  });

  it("47. Registration returns the expected name", () => {
    expect(saveRes.body.user.name).toBe("John Deere");
  });

  it("48. The returned object includes a csrfToken", () => {
    expect(saveRes.body.csrfToken).toBeDefined();

    csrfToken = saveRes.body.csrfToken;
  });
});

// User Authentication
describe("user authentication", () => {
  it("49. You can logon as the newly registered user", async () => {
    const credentials = {
      email: "jdeere@example.com",
      password: "Pa$$word20",
    };

    const res = await agent.post("/api/users/logon").send(credentials);

    expect(res.status).toBe(200);

    csrfToken = res.body.csrfToken;
  });

  it("50. You are logged in and can access /api/tasks", async () => {
    const res = await agent.get("/api/tasks");

    expect(res.status).not.toBe(401);
  });
  it("51. You can log out", async () => {
    const res = await agent
      .post("/api/users/logoff")
      .set("X-CSRF-TOKEN", csrfToken);

    console.log("CSRF token:", csrfToken);
    console.log("Logout status:", res.status);
    console.log("Logout response:", res.body);

    expect(res.status).toBe(200);
  });

  it("52. You are really logged out", async () => {
    const res = await agent.get("/api/tasks");

    expect(res.status).toBe(401);
  });
});

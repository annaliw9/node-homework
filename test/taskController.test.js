require("dotenv").config();
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL; // point to the test database!
const prisma = require("../db/prisma");
const httpMocks = require("node-mocks-http");
const EventEmitter = require("events").EventEmitter;
const {
  index,
  show,
  create,
  update,
  deleteTask,
} = require("../controllers/taskController");

const waitForRouteHandlerCompletion = require("./waitForRouteHandlerCompletion");

// a few useful globals
let user1 = null;
let user2 = null;
let saveRes = null;
let saveData = null;
let saveTaskId = null;

// Setup
beforeAll(async () => {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();

  user1 = await prisma.user.create({
    data: {
      name: "User 1",
      email: "user1@example.com",
      hashedPassword: "Password@123",
    },
  });

  user2 = await prisma.user.create({
    data: {
      name: "User 2",
      email: "user2@example.com",
      hashedPassword: "Password@123",
    },
  });
});

//Task controller tests
describe("testing task creation", () => {
  it("14. cant create a task without a user id", async () => {
    //tests the create controller function by simulating an HTTP POST request without actually starting an Express server.
    const req = httpMocks.createRequest({
      method: "POST",
      body: { title: "first task" },
    });
    //create a mock response object that can be used to capture the response from the controller function. The eventEmitter option allows us to listen for events emitted by the response object, such as the 'end' event that indicates the response has been sent.
    saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
    expect.assertions(1);
    try {
      //execute the controller function and wait for it to complete. If it throws an error, catch it and check that the error is a TypeError.
      await waitForRouteHandlerCompletion(create, req, saveRes);
    } catch (e) {
      expect(e.name).toBe("TypeError");
    }
  });

  it("15. can't create a task with a bogus user id", async () => {
    const req = httpMocks.createRequest({
      method: "POST",
      body: { title: "first task" },
      user: { id: 999999 },
    });

    saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
    expect.assertions(1);

    try {
      await waitForRouteHandlerCompletion(create, req, saveRes);
    } catch (e) {
      expect(e.name).toBe("PrismaClientKnownRequestError");
    }
  });

  it("16. res.statusCode should be 201 if a valid user id and create() succeeds", async () => {
    // user1 = await prisma.user.create({
    //   data: {
    //     name: "User 1",
    //     email: `user1-${Date.now()}@example.com`,
    //     hashedPassword: "Password@123",
    //   },
    // });

    const req = httpMocks.createRequest({
      method: "POST",
      body: { title: "first task" },
      user: { id: user1.id },
    });

    saveRes = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(create, req, saveRes);

    expect(saveRes.statusCode).toBe(201);
    // saveData = saveRes._getJSONData();
  });

  it("17. object returned by create() has the expected title", async () => {
    saveData = saveRes._getJSONData();

    expect(saveData.title).toBe("first task");
  });

  it("18. the object has the right value for isCompleted", () => {
    expect(saveData.isCompleted).toBe(false);
  });

  it("19. the object does not have any value for userId", () => {
    expect(saveData.userId).toBeUndefined();

    saveTaskId = saveData.id;
  });
});

// Additional tests for getting tasks
describe("test getting created tasks", () => {
  it("20. can't get a list of tasks without a user id", async () => {
    const req = httpMocks.createRequest({ method: "GET" });

    const res = httpMocks.createResponse({ eventEmitter: EventEmitter });

    expect.assertions(1);

    try {
      await waitForRouteHandlerCompletion(index, req, res);
    } catch (e) {
      expect(e.name).toBe("TypeError");
    }
  });

  it("21. If you use user1's id on index() the call returns a 200 status.", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
    });
    req.user = { id: user1.id };
    saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
    await waitForRouteHandlerCompletion(index, req, saveRes);
    expect(saveRes.statusCode).toBe(200);
  });

  it("22. The returned object has a tasks array of length 1.", async () => {
    saveData = saveRes._getJSONData();
    expect(saveData.tasks.length).toBe(1);
  });

  it("23. The title in the first array object is as expected", async () => {
    expect(saveData.tasks[0].title).toBe("first task");
  });

  it("24. The first array object does not contain a userId", async () => {
    expect(saveData.tasks[0].userId).toBeUndefined();
  });

  it("25. If you get the list of tasks using the userId from user2, you get a 404", async () => {
    // user2 = await prisma.user.create({
    //   data: {
    //     name: "User 2",
    //     email: `user2-${Date.now()}@example.com`,
    //     hashedPassword: "Password@123",
    //   },
    // });

    const req = httpMocks.createRequest({
      method: "GET",
      user: { id: user2.id },
    });

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(index, req, res);

    expect(res.statusCode).toBe(404);
  });

  it("26. You can retrieve the created task using show()", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
      user: { id: user1.id },
    });

    // show() expects the task ID in req.params.id as a string
    req.params = { id: saveTaskId.toString() };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(show, req, res);

    expect(res.statusCode).toBe(200);
  });

  it("27. User2 cannot retrieve User1's task", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
      user: { id: user2.id },
    });

    req.params = { id: saveTaskId.toString() };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(show, req, res);

    expect(res.statusCode).toBe(404);
  });
});

// Additional tests for update and delete operations
describe("testing task update and delete", () => {
  it("28. User1 can set the task to isCompleted: true", async () => {
    const req = httpMocks.createRequest({
      method: "PUT",
      body: { isCompleted: true },
      user: { id: user1.id },
    });

    req.params = { id: saveTaskId.toString() };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(update, req, res);

    expect(res.statusCode).toBe(200);
  });

  it("29. User2 can't update User1's task", async () => {
    const req = httpMocks.createRequest({
      method: "PUT",
      body: { isCompleted: true },
      user: { id: user2.id },
    });

    req.params = { id: saveTaskId.toString() };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(update, req, res);

    expect(res.statusCode).toBe(404);
  });

  it("30. User2 can't delete User1's task", async () => {
    const req = httpMocks.createRequest({
      method: "DELETE",
      user: { id: user2.id },
    });

    req.params = { id: saveTaskId.toString() };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(deleteTask, req, res);

    expect(res.statusCode).toBe(404);
  });

  it("31. User1 can delete their own task", async () => {
    const req = httpMocks.createRequest({
      method: "DELETE",
      user: { id: user1.id },
    });

    req.params = { id: saveTaskId.toString() };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(deleteTask, req, res);

    expect(res.statusCode).toBe(200);
  });

  it("32. Retrieving User1's tasks now returns a 404", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
      user: { id: user1.id },
    });

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(index, req, res);

    expect(res.statusCode).toBe(404);
  });
});

// Cleanup
afterAll(async () => {
  await prisma.$disconnect();
});

const managerMiddleware = require("../middleware/managerMiddleware");

describe("managerMiddleware", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {
      user: {},
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    next = jest.fn();
  });

  test("1. should return 401 if user is not authenticated", () => {
    req.user = undefined;

    managerMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Unauthorized",
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("2. should return 401 if user has no roles", () => {
    req.user = { id: 1, roles: null };

    managerMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Unauthorized",
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("3. should return 401 if user is not a manager", () => {
    req.user = { id: 1, roles: "user" };

    managerMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Unauthorized",
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("4. should call next if user is a manager", () => {
    req.user = { id: 2, roles: "manager" };

    managerMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  test("5. should allow manager when user has multiple roles", () => {
    req.user = { id: 2, roles: "user,manager" };

    managerMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});

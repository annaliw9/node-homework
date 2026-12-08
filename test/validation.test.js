const { userSchema } = require("../validation/userSchema");
const { taskSchema } = require("../validation/taskSchema");
const { patchTaskSchema } = require("../validation/taskSchema");

//This test reports a failure in two cases. First, validation might return an error, but the error might not include a detail.context with a key of password. In that case, the matcher fails. Second, validation might find no problem and return a value instead of an error. In that case, error would be null, so error.details throws an error. Either way, the test fails, which is what we want. Other it() blocks in the file will still run.

//User object validation tests
describe("user object validation tests", () => {
  //it fn defines a single test
  it("1. doesn't permit a trivial password", () => {
    //validate the user object against the schema
    const { error } = userSchema.validate(
      { name: "Bob", email: "bob@sample.com", password: "password" },
      { abortEarly: false }, //abortEarly: false means that Joi will continue validating all fields and return all errors, rather than stopping at the first error
    );
    expect(
      // Check that the error details contain a validation error for the password field
      error.details.find((detail) => detail.context.key == "password"),
    ).toBeDefined();
  });

  it("2. requires an email be specified", () => {
    const { error } = userSchema.validate(
      { name: "Bob", password: "Password@123" },
      { abortEarly: false },
    );
    expect(error.details.find((d) => d.context.key == "email")).toBeDefined();
  });

  it("3. does not accept an invalid email", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "invalid-email", password: "Password@123" },
      { abortEarly: false },
    );
    expect(error.details.find((d) => d.context.key == "email")).toBeDefined();
  });

  it("4. requires a password be specified", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "bob@sample.com" },
      { abortEarly: false },
    );
    expect(
      error.details.find((d) => d.context.key == "password"),
    ).toBeDefined();
  });

  it("5. requires a name be specified", () => {
    const { error } = userSchema.validate(
      { email: "bob@sample.com", password: "Password@123" },
      { abortEarly: false },
    );
    expect(error.details.find((d) => d.context.key == "name")).toBeDefined();
  });

  it("6. requires name to be at least 3 to 30 characters long", () => {
    const { error } = userSchema.validate(
      {
        name: "Bo",
        email: "bob@sample.com",
        password: "Password@123",
      },
      { abortEarly: false },
    );
    expect(error.details.find((d) => d.context.key == "name")).toBeDefined();
  });

  it("7. returns no error for a valid user object", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "bob@sample.com", password: "Password@123" },
      { abortEarly: false },
    );
    expect(error).toBeFalsy();
  });
});

//Task object validation tests
describe("task object validation tests", () => {
  it("8. requires a title be specified", () => {
    const { error } = taskSchema.validate(
      { priority: "medium", isCompleted: false },
      { abortEarly: false },
    );
    expect(error.details.find((d) => d.context.key == "title")).toBeDefined();
  });

  it("9. requires isCompleted value must be valid", () => {
    const { error } = taskSchema.validate(
      { title: "Complete Homework", priority: "medium", isCompleted: "Yes" },
      { abortEarly: false },
    );
    expect(
      error.details.find((d) => d.context.key == "isCompleted"),
    ).toBeDefined();
  });

  it("10. default of false is set for isCompleted when not specified", () => {
    const { error } = taskSchema.validate(
      { title: "Complete Homework", priority: "medium" },
      { abortEarly: false },
    );
    expect(error).toBeFalsy();
  });

  it("11. keeps isCompleted as true after validation", () => {
    const { value } = taskSchema.validate(
      { title: "Complete Homework", priority: "medium", isCompleted: true },
      { abortEarly: false },
    );
    expect(value.isCompleted).toBe(true);
  });

  it("12. patchTaskSchema does not require a title", () => {
    const { error } = patchTaskSchema.validate(
      {
        priority: "medium",
        isCompleted: true,
      },
      { abortEarly: false },
    );
    expect(error).toBeFalsy();
  });

  it("13. keeps isCompleted undefined when no value is provided", () => {
    const { value } = patchTaskSchema.validate(
      { title: "Complete Homework", priority: "medium" },
      { abortEarly: false },
    );
    expect(value.isCompleted).toBeUndefined();
  });
});

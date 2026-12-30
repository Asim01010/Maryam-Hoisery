import User from "./users.model.js";

export const createUser = async (data) => {
  return User.create(data);
};

export const findUserByEmail = async (email, includePassword = false) => {
  const query = User.findOne({
    email: email.toLowerCase().trim(),
  });

  if (includePassword) {
    query.select("+password");
  }

  return query;
};

export const findUserById = async (id) => {
  return User.findById(id);
};

export const updateLastLogin = async (id) => {
  return User.findByIdAndUpdate(
    id,
    {
      $set: {
        lastLogin: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );
};

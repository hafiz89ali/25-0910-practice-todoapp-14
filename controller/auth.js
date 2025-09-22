import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { configDotenv } from "dotenv";

configDotenv();

import database from "../database/connection.js";

async function registerUser(req, res) {
  // get data from client
  const username = req.body.username;
  const email = req.body.email;
  const password = req.body.password;
  const confirmPassword = req.body.confirmPassword;
  console.log("Successfully get data from client.");

  //   check if all fields are present
  if (!username || !email || !password || !confirmPassword) {
    return res.status(401).json({ error: "All fields are required." });
  }
  console.log("All data present.");

  //   check if email is valid
  const emailRegex = /\S+@\S+.\S+/;
  if (!emailRegex.test(email)) {
    return res.status(401).json({ error: "Invalid email." });
  }
  console.log("Email is valid.");

  //   check if password is match
  if (password !== confirmPassword) {
    return res.status(401).json({ error: "Password did not match." });
  }
  console.log("Password is match.");

  //   encoding password
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync(password, salt);
  console.log("Password encoded.");

  const insertUserSQL = `
    INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id
  `;

  try {
    const resDb = await database.query(insertUserSQL, [
      username,
      email,
      hashedPassword,
    ]);
    console.log("Data saved to database.");

    const user = resDb.rows[0];
    const userId = user.id;
    const resData = {
      message: "User registered.",
      data: {
        userId,
        username,
        email,
      },
    };

    console.log("User registered.");
    return res.status(200).json(resData);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message });
  }
}

async function loginUser(req, res) {
  // get data from client
  const email = req.body.email;
  const password = req.body.password;
  console.log("Successfully get data from client.");

  //   check all fileds are present
  if (!email || !password) {
    return res.status(401).json("All fields are required.");
  }
  console.log("All data is present.");

  //   check email is valid
  const emailRegex = /\S+@\S+\.\S+/;
  if (!emailRegex.test(email)) {
    return res.status(401).json("Invalid email.");
  }
  console.log("Email is valid.");

  const selectUserSQL = `
    SELECT * FROM users WHERE email = $1
  `;
  try {
    const resDb = await database.query(selectUserSQL, [email]);
    if (resDb.rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    console.log("Email verified.");

    const user = resDb.rows[0];

    const dbPassword = user.password;
    const passwordIsMatch = bcrypt.compareSync(password, dbPassword);
    if (!passwordIsMatch) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    console.log("Password verified.");

    const tokenData = {
      id: user.id,
      username: user.username,
      email: user.email,
    };
    const token = jwt.sign(tokenData, process.env.JWT_SECRET);
    console.log("Token created.");

    const resData = {
      message: "Login successfully.",
      data: token,
    };
    return res.status(200).json(resData);
  } catch (error) {
    console.error({ error: error.message });
    return res.status(401).json({ error: error.message });
  }
}

const authController = {
  registerUser,
  loginUser,
};

export default authController;

import jwt from "jsonwebtoken";
import { configDotenv } from "dotenv";

import database from "../database/connection.js";
configDotenv();

async function isAuth(req, res, next) {
  // get token from header
  const headers = req.headers;
  const token = headers?.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Unauthorized." });
  }
  console.log("Token retrieved from header.");

  try {
    const decoded = await jwt.verify(token, process.env.JWT_SECRET);

    // verify token expiration
    console.log("Check token expiration.");
    const producedAt = new Date(decoded.iat * 1000);
    const now = new Date();
    const timeDiff = now - producedAt;
    const diffInHours = timeDiff / 1000 / 60 / 60;
    console.log(`Token produced at ${producedAt}.`);
    console.log(`Current time is ${now}.`);
    console.log(`Time different is ${diffInHours}`);
    if (diffInHours > 1) {
      console.error({ message: "Token expired." });
      return res.status(401).json({ error: "Unauthorized." });
    }
    console.log("Token is still valid.");

    // verify user data from database
    console.log("Compare user data from database.");
    const query = `
        SELECT * FROM users WHERE id = $1 AND username = $2 AND email = $3
    `;
    const resDb = await database.query(query, [
      decoded.id,
      decoded.username,
      decoded.email,
    ]);
    if (resDb.rows.length === 0) {
      return res.status(401).json({ message: "Unauthorized." });
    }
    console.log("User is valid.");

    // reassign user to token
    req.user = {
      id: decoded.id,
      username: decoded.username,
      email: decoded.email,
    };
    console.log("Reassign data.");

    next();
  } catch (error) {
    console.error({ error });
    return res.status(401).json({ message: "Unauthorized." });
  }
}

export default isAuth;

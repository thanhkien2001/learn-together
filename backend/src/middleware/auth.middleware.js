import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protectRoute = async (req, res, next) => {
  try {
    const token = req.cookies.jwt;

    if (!token) {
      // Log for debugging in development
      if (process.env.NODE_ENV === "development") {
        console.log("No token found. Request details:", {
          cookies: req.cookies,
          cookieHeader: req.headers.cookie,
          origin: req.headers.origin,
          referer: req.headers.referer,
          host: req.headers.host,
          url: req.url,
        });
      }
      return res.status(401).json({ message: "Unauthorized - No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    if (!decoded) {
      return res.status(401).json({ message: "Unauthorized - Invalid token" });
    }

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({ message: "Unauthorized - User not found" });
    }

    req.user = user;

    next();
  } catch (error) {
    // Handle JWT verification errors specifically
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Unauthorized - Invalid token" });
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Unauthorized - Token expired" });
    }
    
    console.log("Error in protectRoute middleware", error);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
};

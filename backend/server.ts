// ------------------------------------------------------------
// Backend API server: connects to MongoDB and handles /api requests.
// ------------------------------------------------------------

// NOTE: Bun automatically reads the .env file, so values like
// process.env.MONGODB_URI are ready to use. No extra package needed!

import express, { type Request, type Response } from "express";
import mongoose from "mongoose";
import User, { type IUser } from "./models/User";
import type {
  ApiResponse,
  DeleteAccountBody,
  LoginBody,
  PublicUser,
  SignupBody,
  UpdateProfileBody,
} from "../shared/types";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const FRONTEND_PORT = Number(process.env.FRONTEND_PORT) || 5173;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || `http://kavyashreegj.duckdns.org:${FRONTEND_PORT}`;

function toPublicUser(user: IUser & { _id: { toString(): string } }): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    usn: user.usn || "",
    email: user.email,
    dept: user.dept,
    dateOfBirth: user.dateOfBirth || "",
    gender: user.gender || "",
    bloodGroup: user.bloodGroup || "",
    phone: user.phone || "",
    address: user.address || "",
    admissionYear: user.admissionYear || "",
    quota: user.quota || "",
    section: user.section || "",
    proctor: user.proctor || "",
    guardianName: user.guardianName || "",
    guardianRelationship: user.guardianRelationship || "",
    emergencyContact: user.emergencyContact || "",
  };
}

app.use((req, res, next) => {
  const origin = req.get("Origin");
  if (origin === FRONTEND_ORIGIN) {
    res.setHeader("Access-Control-Allow-Origin", FRONTEND_ORIGIN);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }

  if (req.method === "OPTIONS") {
    res.sendStatus(origin === FRONTEND_ORIGIN ? 204 : 403);
    return;
  }

  next();
});
app.use(express.json());

app.post(
  "/api/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      const { name, usn, email, dept, password } = req.body;

      if (!name || !usn || !email || !dept || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }

      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      const hashedPassword = await Bun.password.hash(password);
      const user = await User.create({ name, usn, email, dept, password: hashedPassword });

      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: toPublicUser(user),
      });
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

app.post(
  "/api/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }

      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      res.json({
        message: `Welcome back, ${user.name}!`,
        user: toPublicUser(user),
      });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

app.put(
  "/api/users/:id",
  async (
    req: Request<{ id: string }, ApiResponse, Partial<UpdateProfileBody>>,
    res: Response<ApiResponse>
  ) => {
    try {
      const { id } = req.params;
      const body = req.body ?? {};

      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ message: "Invalid account ID." });
        return;
      }
      const currentUser = await User.findById(id);
      if (!currentUser) {
        res.status(404).json({ message: "Account not found." });
        return;
      }

      const fields: (keyof UpdateProfileBody)[] = [
        "usn",
        "dateOfBirth",
        "gender",
        "bloodGroup",
        "phone",
        "address",
        "admissionYear",
        "quota",
        "section",
        "proctor",
        "guardianName",
        "guardianRelationship",
        "emergencyContact",
      ];
      if (fields.some((field) => body[field] !== undefined && typeof body[field] !== "string")) {
        res.status(400).json({ message: "Profile details must be valid text values." });
        return;
      }

      const name = typeof body.name === "string" ? body.name.trim() : "";
      const usn = typeof body.usn === "string" ? body.usn.trim().toUpperCase() : currentUser.usn || "";
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const dept = typeof body.dept === "string" ? body.dept.trim() : "";
      if (!name || !usn || !email || !dept) {
        res.status(400).json({ message: "Please fill in your name, USN, email, and department." });
        return;
      }

      const existingEmail = await User.findOne({ email, _id: { $ne: id } });
      if (existingEmail) {
        res.status(409).json({ message: "This email is already in use." });
        return;
      }
      const existingUsn = await User.findOne({ usn, _id: { $ne: id } });
      if (existingUsn) {
        res.status(409).json({ message: "This USN is already assigned to another account." });
        return;
      }

      const profile = {
        name,
        usn,
        email,
        dept,
        dateOfBirth: typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : currentUser.dateOfBirth || "",
        gender: typeof body.gender === "string" ? body.gender.trim() : currentUser.gender || "",
        bloodGroup: typeof body.bloodGroup === "string" ? body.bloodGroup.trim() : currentUser.bloodGroup || "",
        phone: typeof body.phone === "string" ? body.phone.trim() : currentUser.phone || "",
        address: typeof body.address === "string" ? body.address.trim() : currentUser.address || "",
        admissionYear: typeof body.admissionYear === "string" ? body.admissionYear.trim() : currentUser.admissionYear || "",
        quota: typeof body.quota === "string" ? body.quota.trim() : currentUser.quota || "",
        section: typeof body.section === "string" ? body.section.trim() : currentUser.section || "",
        proctor: typeof body.proctor === "string" ? body.proctor.trim() : currentUser.proctor || "",
        guardianName: typeof body.guardianName === "string" ? body.guardianName.trim() : currentUser.guardianName || "",
        guardianRelationship: typeof body.guardianRelationship === "string" ? body.guardianRelationship.trim() : currentUser.guardianRelationship || "",
        emergencyContact: typeof body.emergencyContact === "string" ? body.emergencyContact.trim() : currentUser.emergencyContact || "",
      };

      const user = await User.findByIdAndUpdate(
        id,
        profile,
        { new: true, runValidators: true }
      );
      if (!user) {
        res.status(404).json({ message: "Account not found." });
        return;
      }

      res.json({
        message: "Profile updated successfully.",
        user: toPublicUser(user),
      });
    } catch (err) {
      console.error("Profile update error:", err);
      res.status(500).json({ message: "Could not update your profile. Please try again." });
    }
  }
);

app.delete(
  "/api/users/:id",
  async (
    req: Request<{ id: string }, ApiResponse, Partial<DeleteAccountBody>>,
    res: Response<ApiResponse>
  ) => {
    try {
      const { id } = req.params;
      const password = req.body?.password;

      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ message: "Invalid account ID." });
        return;
      }
      if (typeof password !== "string" || !password) {
        res.status(400).json({ message: "Please enter your password to delete your account." });
        return;
      }

      const user = await User.findById(id);
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid account or password." });
        return;
      }

      const result = await User.deleteOne({ _id: user._id });
      if (result.deletedCount === 0) {
        res.status(404).json({ message: "Account not found." });
        return;
      }

      res.json({ message: "Your account has been deleted." });
    } catch (err) {
      console.error("Account deletion error:", err);
      res.status(500).json({ message: "Could not delete your account. Please try again." });
    }
  }
);

// ---------- Connect to MongoDB, then start the server ----------
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("❌ MONGODB_URI is missing. Did you create the .env file? (see README Step 5)");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  console.log("✅ Connected to MongoDB Atlas");
  app.listen(PORT, () => {
    console.log(`🚀 Backend API is running at http://localhost:${PORT}`);
  });
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error("❌ Could not connect to MongoDB:", message);
  process.exit(1);
}

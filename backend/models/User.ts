// ------------------------------------------------------------
// backend/models/User.ts
// A "model" describes what a User looks like in the database.
// Mongoose will create a collection called "users" in MongoDB.
// ------------------------------------------------------------

import mongoose, { Schema } from "mongoose";

// 1. A TypeScript interface: the shape of a user in our code
export interface IUser {
  name: string;
  usn: string;
  email: string;
  dept: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  phone: string;
  address: string;
  admissionYear: string;
  quota: string;
  section: string;
  proctor: string;
  guardianName: string;
  guardianRelationship: string;
  emergencyContact: string;
  password: string; // this is the HASH, never the real password
  createdAt: Date;
  updatedAt: Date;
}

// 2. A Mongoose schema: the rules for a user in the database
//    <IUser> links the two, so TypeScript knows what fields a user has
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    usn: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    email: {
      type: String,
      required: true,
      unique: true, // two users cannot have the same email
      lowercase: true, // "Ravi@Mail.com" is saved as "ravi@mail.com"
      trim: true,
    },
     dept: {            // ← NEW
      type: String,
      required: true,  // signup fails if dept is empty
      trim: true,      // "  CSE " is saved as "CSE"
      uppercase: true, // "cse" is saved as "CSE"
    },
    dateOfBirth: { type: String, default: "", trim: true },
    gender: { type: String, default: "", trim: true },
    bloodGroup: { type: String, default: "", trim: true, uppercase: true },
    phone: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    admissionYear: { type: String, default: "", trim: true },
    quota: { type: String, default: "", trim: true },
    section: { type: String, default: "", trim: true, uppercase: true },
    proctor: { type: String, default: "", trim: true },
    guardianName: { type: String, default: "", trim: true },
    guardianRelationship: { type: String, default: "", trim: true },
    emergencyContact: { type: String, default: "", trim: true },
    password: {
      type: String,
      required: true,
      // NOTE: we never save the real password.
      // We save a "hash" (scrambled version) made by Bun.password.
    },
  },
  {
    timestamps: true, // automatically adds createdAt and updatedAt
  }
);

// 3. The model: what we use to find, create and update users
const User = mongoose.model<IUser>("User", userSchema);

export default User;

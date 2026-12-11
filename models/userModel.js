const mongoose = require("mongoose");
const crypto = require("crypto");

//schema design
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "name is required"],
    },
    email: {
      type: String,
      required: [true, "email is required and should be unique"],
      unique: true,
    },
    password: {
      type: String,
      required: [true, "password is required"],
    },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(this.password, salt, 1000, 64, "sha256")
    .toString("hex");
  this.password = hash;
  this.salt = salt;
});

// Method to compare password for login
userSchema.methods.comparePassword = async function (candidatePassword) {
  const hash = crypto
    .pbkdf2Sync(candidatePassword, this.salt, 1000, 64, "sha256")
    .toString("hex");
  return this.password === hash;
};

//export
const userModel = mongoose.model("users", userSchema);
module.exports = userModel;

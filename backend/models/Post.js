const mongoose = require("mongoose");

const HTTP_URL_REGEX = /^https?:\/\/.+/i;

const likeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    username: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    username: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true, trim: true },
    text: { type: String, trim: true, maxlength: 1000, default: "" },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: "",
      validate: {
        validator: (value) => !value || HTTP_URL_REGEX.test(value),
        message: "Image URL must start with http:// or https://.",
      },
    },
    likes: { type: [likeSchema], default: [] },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true }
);

postSchema.pre("validate", function (next) {
  const hasText = Boolean(this.text && this.text.trim().length > 0);
  const hasImage = Boolean(this.imageUrl && this.imageUrl.trim().length > 0);

  if (!hasText && !hasImage) {
    this.invalidate("text", "Post must include text, an image, or both.");
  }

  if (typeof next === "function") {
    return next();
  }
});

module.exports = mongoose.model("Post", postSchema);

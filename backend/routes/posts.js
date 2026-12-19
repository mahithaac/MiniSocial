const express = require("express");
const Post = require("../models/Post");
const auth = require("../middleware/auth");

const router = express.Router();
const HTTP_URL_REGEX = /^https?:\/\/.+/i;

// GET /api/posts?page=1&limit=10 (public feed with server-side pagination)
router.get("/", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      Post.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Post.countDocuments(),
    ]);

    const totalPages = Math.max(Math.ceil(total / limit), 1);

    return res.json({
      posts,
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (err) {
    console.error("GET /api/posts error:", err);
    return res.status(500).json({ message: "Failed to load feed." });
  }
});

// POST /api/posts (protected: create post with text, imageUrl, or both)
router.post("/", auth, async (req, res) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const imageUrl = typeof req.body?.imageUrl === "string" ? req.body.imageUrl.trim() : "";

    if (!text && !imageUrl) {
      return res.status(400).json({ message: "Add text, an image URL, or both to post." });
    }

    if (imageUrl && !HTTP_URL_REGEX.test(imageUrl)) {
      return res.status(400).json({ message: "Image URL must start with http:// or https://." });
    }

    const post = await Post.create({
      authorId: req.user.id,
      authorName: req.user.username,
      text,
      imageUrl,
    });

    return res.status(201).json({ post });
  } catch (err) {
    console.error("POST /api/posts error:", err);
    if (err.name === "ValidationError") {
      const firstMessage = Object.values(err.errors)[0]?.message || err.message;
      return res.status(400).json({ message: firstMessage });
    }
    return res.status(500).json({ message: "Failed to create post." });
  }
});

// POST /api/posts/:id/like (protected: toggle like & store username)
router.post("/:id/like", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    const existingIndex = post.likes.findIndex(
      (entry) => entry.userId.toString() === req.user.id
    );

    if (existingIndex >= 0) {
      post.likes.splice(existingIndex, 1);
    } else {
      post.likes.push({ userId: req.user.id, username: req.user.username });
    }

    await post.save();
    return res.json({ post });
  } catch (err) {
    console.error("POST /api/posts/:id/like error:", err);
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid post ID." });
    }
    return res.status(500).json({ message: "Failed to update like." });
  }
});

// POST /api/posts/:id/comments (protected: add comment & store username)
router.post("/:id/comments", auth, async (req, res) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res.status(400).json({ message: "Comment cannot be empty." });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    post.comments.push({
      userId: req.user.id,
      username: req.user.username,
      text,
    });

    await post.save();
    return res.status(201).json({ post });
  } catch (err) {
    console.error("POST /api/posts/:id/comments error:", err);
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid post ID." });
    }
    return res.status(500).json({ message: "Failed to add comment." });
  }
});

// DELETE /api/posts/:id (protected: delete only your own post)
router.delete("/:id", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (post.authorId.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own posts." });
    }

    await post.deleteOne();
    return res.json({ message: "Post deleted." });
  } catch (err) {
    console.error("DELETE /api/posts/:id error:", err);
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid post ID." });
    }
    return res.status(500).json({ message: "Failed to delete post." });
  }
});

module.exports = router;

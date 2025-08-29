import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertPostSchema, insertCategorySchema, insertPageSchema, insertMediaSchema } from "@shared/schema";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

// Middleware for authentication
const authenticateToken = async (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await storage.getUser(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, message: 'Invalid token' });
  }
};

// Check if user has required role
const requireRole = (roles: string[]) => (req: any, res: any, next: any) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  }
  next();
};

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username and password required' });
      }

      const user = await storage.getUserByUsername(username) || await storage.getUserByEmail(username);
      if (!user || !user.isActive) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const isValidPassword = await storage.validatePassword(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });
      
      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      
      res.json({
        success: true,
        message: 'Login successful',
        data: {
          token,
          user: userWithoutPassword
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username) || 
                          await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'User already exists' });
      }

      const user = await storage.createUser(userData);
      const { password: _, ...userWithoutPassword } = user;
      
      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: userWithoutPassword
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: any, res) => {
    const { password: _, ...userWithoutPassword } = req.user;
    res.json({
      success: true,
      data: userWithoutPassword
    });
  });

  // Users routes
  app.get("/api/users", authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const result = await storage.getAllUsers(req.query);
      res.json({
        success: true,
        data: {
          users: result.users.map(({ password: _, ...user }) => user),
          total: result.total,
          page: parseInt(req.query.page) || 1,
          limit: parseInt(req.query.limit) || 10
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  app.post("/api/users", authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      const { password: _, ...userWithoutPassword } = user;
      
      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: userWithoutPassword
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.put("/api/users/:id", authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Users can only update themselves unless they're admin
      if (req.user.id !== id && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Permission denied' });
      }

      const updateData = { ...req.body };
      delete updateData.password; // Don't allow password updates through this endpoint
      
      const user = await storage.updateUser(id, updateData);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json({
        success: true,
        message: 'User updated successfully',
        data: userWithoutPassword
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.delete("/api/users/:id", authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      
      if (req.user.id === id) {
        return res.status(400).json({ success: false, message: 'Cannot delete yourself' });
      }

      const deleted = await storage.deleteUser(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  // Categories routes
  app.get("/api/categories", async (req, res) => {
    try {
      const result = await storage.getAllCategories(req.query);
      res.json({
        success: true,
        data: {
          categories: result.categories,
          total: result.total,
          page: parseInt(req.query.page as string) || 1,
          limit: parseInt(req.query.limit as string) || 10
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  app.post("/api/categories", authenticateToken, requireRole(['admin', 'editor']), async (req: any, res) => {
    try {
      const categoryData = insertCategorySchema.parse({
        ...req.body,
        createdById: req.user.id
      });
      
      const category = await storage.createCategory(categoryData);
      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: category
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.put("/api/categories/:id", authenticateToken, requireRole(['admin', 'editor']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const category = await storage.updateCategory(id, req.body);
      
      if (!category) {
        return res.status(404).json({ success: false, message: 'Category not found' });
      }

      res.json({
        success: true,
        message: 'Category updated successfully',
        data: category
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.delete("/api/categories/:id", authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteCategory(id);
      
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Category not found' });
      }

      res.json({
        success: true,
        message: 'Category deleted successfully'
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  // Posts routes
  app.get("/api/posts", async (req, res) => {
    try {
      const result = await storage.getAllPosts(req.query);
      res.json({
        success: true,
        data: {
          posts: result.posts,
          total: result.total,
          page: parseInt(req.query.page as string) || 1,
          limit: parseInt(req.query.limit as string) || 10
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  app.get("/api/posts/:id", async (req, res) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post) {
        return res.status(404).json({ success: false, message: 'Post not found' });
      }

      res.json({
        success: true,
        data: post
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  app.post("/api/posts", authenticateToken, async (req: any, res) => {
    try {
      const postData = insertPostSchema.parse({
        ...req.body,
        authorId: req.user.id
      });
      
      const post = await storage.createPost(postData);
      res.status(201).json({
        success: true,
        message: 'Post created successfully',
        data: post
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.put("/api/posts/:id", authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      const existingPost = await storage.getPost(id);
      
      if (!existingPost) {
        return res.status(404).json({ success: false, message: 'Post not found' });
      }

      // Check permissions
      if (existingPost.authorId !== req.user.id && !['admin', 'editor'].includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Permission denied' });
      }

      const post = await storage.updatePost(id, req.body);
      res.json({
        success: true,
        message: 'Post updated successfully',
        data: post
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.delete("/api/posts/:id", authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      const existingPost = await storage.getPost(id);
      
      if (!existingPost) {
        return res.status(404).json({ success: false, message: 'Post not found' });
      }

      // Check permissions
      if (existingPost.authorId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Permission denied' });
      }

      const deleted = await storage.deletePost(id);
      res.json({
        success: true,
        message: 'Post deleted successfully'
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  // Pages routes
  app.get("/api/pages", async (req, res) => {
    try {
      const result = await storage.getAllPages(req.query);
      res.json({
        success: true,
        data: {
          pages: result.pages,
          total: result.total,
          page: parseInt(req.query.page as string) || 1,
          limit: parseInt(req.query.limit as string) || 10
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  app.post("/api/pages", authenticateToken, requireRole(['admin', 'editor']), async (req: any, res) => {
    try {
      const pageData = insertPageSchema.parse({
        ...req.body,
        authorId: req.user.id
      });
      
      const page = await storage.createPage(pageData);
      res.status(201).json({
        success: true,
        message: 'Page created successfully',
        data: page
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.put("/api/pages/:id", authenticateToken, requireRole(['admin', 'editor']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const page = await storage.updatePage(id, req.body);
      
      if (!page) {
        return res.status(404).json({ success: false, message: 'Page not found' });
      }

      res.json({
        success: true,
        message: 'Page updated successfully',
        data: page
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.delete("/api/pages/:id", authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deletePage(id);
      
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Page not found' });
      }

      res.json({
        success: true,
        message: 'Page deleted successfully'
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  // Media routes
  app.get("/api/media", authenticateToken, async (req, res) => {
    try {
      const result = await storage.getAllMedia(req.query);
      res.json({
        success: true,
        data: {
          media: result.media,
          total: result.total,
          page: parseInt(req.query.page as string) || 1,
          limit: parseInt(req.query.limit as string) || 10
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  app.post("/api/media", authenticateToken, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }

      const mediaData = insertMediaSchema.parse({
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path,
        url: `/uploads/${req.file.filename}`,
        type: req.file.mimetype.startsWith('image/') ? 'image' : 'other',
        uploadedById: req.user.id,
        ...req.body
      });
      
      const media = await storage.createMedia(mediaData);
      res.status(201).json({
        success: true,
        message: 'Media uploaded successfully',
        data: media
      });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Invalid data' });
    }
  });

  app.delete("/api/media/:id", authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      const existingMedia = await storage.getMedia(id);
      
      if (!existingMedia) {
        return res.status(404).json({ success: false, message: 'Media not found' });
      }

      // Check permissions
      if (existingMedia.uploadedById !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Permission denied' });
      }

      const deleted = await storage.deleteMedia(id);
      res.json({
        success: true,
        message: 'Media deleted successfully'
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", authenticateToken, async (req: any, res) => {
    try {
      const postsResult = await storage.getAllPosts();
      const usersResult = await storage.getAllUsers();
      const categoriesResult = await storage.getAllCategories();
      
      const publishedPosts = postsResult.posts.filter(p => p.status === 'published');
      const totalViews = postsResult.posts.reduce((sum, post) => sum + (post.views || 0), 0);
      
      res.json({
        success: true,
        data: {
          totalPosts: postsResult.total,
          publishedPosts: publishedPosts.length,
          totalViews,
          totalUsers: usersResult.total,
          totalCategories: categoriesResult.total
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

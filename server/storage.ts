import { type User, type InsertUser, type Category, type InsertCategory, type Post, type InsertPost, type Page, type InsertPage, type Media, type InsertMedia } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(filters?: any): Promise<{ users: User[], total: number }>;

  // Authentication
  validatePassword(password: string, hashedPassword: string): Promise<boolean>;

  // Categories
  getCategory(id: string): Promise<Category | undefined>;
  getCategoryBySlug(slug: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<boolean>;
  getAllCategories(filters?: any): Promise<{ categories: Category[], total: number }>;

  // Posts
  getPost(id: string): Promise<Post | undefined>;
  getPostBySlug(slug: string): Promise<Post | undefined>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, post: Partial<InsertPost>): Promise<Post | undefined>;
  deletePost(id: string): Promise<boolean>;
  getAllPosts(filters?: any): Promise<{ posts: Post[], total: number }>;
  incrementPostViews(id: string): Promise<void>;

  // Pages
  getPage(id: string): Promise<Page | undefined>;
  getPageBySlug(slug: string): Promise<Page | undefined>;
  createPage(page: InsertPage): Promise<Page>;
  updatePage(id: string, page: Partial<InsertPage>): Promise<Page | undefined>;
  deletePage(id: string): Promise<boolean>;
  getAllPages(filters?: any): Promise<{ pages: Page[], total: number }>;

  // Media
  getMedia(id: string): Promise<Media | undefined>;
  createMedia(media: InsertMedia): Promise<Media>;
  updateMedia(id: string, media: Partial<InsertMedia>): Promise<Media | undefined>;
  deleteMedia(id: string): Promise<boolean>;
  getAllMedia(filters?: any): Promise<{ media: Media[], total: number }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private categories: Map<string, Category>;
  private posts: Map<string, Post>;
  private pages: Map<string, Page>;
  private media: Map<string, Media>;

  constructor() {
    this.users = new Map();
    this.categories = new Map();
    this.posts = new Map();
    this.pages = new Map();
    this.media = new Map();
    
    // Create default admin user
    this.createDefaultAdmin();
  }

  private async createDefaultAdmin() {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    const admin: User = {
      id: randomUUID(),
      username: "admin",
      email: "admin@cms.com",
      password: hashedPassword,
      firstName: "Admin",
      lastName: "User",
      avatar: null,
      bio: null,
      role: "admin",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(admin.id, admin);
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const user: User = {
      ...insertUser,
      id: randomUUID(),
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: string, updateData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const updatedUser = {
      ...user,
      ...updateData,
      updatedAt: new Date(),
    };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async deleteUser(id: string): Promise<boolean> {
    return this.users.delete(id);
  }

  async getAllUsers(filters: any = {}): Promise<{ users: User[], total: number }> {
    let users = Array.from(this.users.values());
    
    if (filters.role) {
      users = users.filter(user => user.role === filters.role);
    }
    
    if (filters.search) {
      const search = filters.search.toLowerCase();
      users = users.filter(user => 
        user.username.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search) ||
        (user.firstName && user.firstName.toLowerCase().includes(search)) ||
        (user.lastName && user.lastName.toLowerCase().includes(search))
      );
    }

    const total = users.length;
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    
    users = users.slice(skip, skip + limit);
    
    return { users, total };
  }

  async validatePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  // Category methods
  async getCategory(id: string): Promise<Category | undefined> {
    return this.categories.get(id);
  }

  async getCategoryBySlug(slug: string): Promise<Category | undefined> {
    return Array.from(this.categories.values()).find(category => category.slug === slug);
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    const category: Category = {
      ...insertCategory,
      id: randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.categories.set(category.id, category);
    return category;
  }

  async updateCategory(id: string, updateData: Partial<InsertCategory>): Promise<Category | undefined> {
    const category = this.categories.get(id);
    if (!category) return undefined;

    const updatedCategory = {
      ...category,
      ...updateData,
      updatedAt: new Date(),
    };
    this.categories.set(id, updatedCategory);
    return updatedCategory;
  }

  async deleteCategory(id: string): Promise<boolean> {
    return this.categories.delete(id);
  }

  async getAllCategories(filters: any = {}): Promise<{ categories: Category[], total: number }> {
    let categories = Array.from(this.categories.values());
    
    if (filters.search) {
      const search = filters.search.toLowerCase();
      categories = categories.filter(category => 
        category.name.toLowerCase().includes(search) ||
        (category.description && category.description.toLowerCase().includes(search))
      );
    }

    const total = categories.length;
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    
    categories = categories.slice(skip, skip + limit);
    
    return { categories, total };
  }

  // Post methods
  async getPost(id: string): Promise<Post | undefined> {
    return this.posts.get(id);
  }

  async getPostBySlug(slug: string): Promise<Post | undefined> {
    return Array.from(this.posts.values()).find(post => post.slug === slug);
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const post: Post = {
      ...insertPost,
      id: randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.posts.set(post.id, post);
    return post;
  }

  async updatePost(id: string, updateData: Partial<InsertPost>): Promise<Post | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;

    const updatedPost = {
      ...post,
      ...updateData,
      updatedAt: new Date(),
    };
    this.posts.set(id, updatedPost);
    return updatedPost;
  }

  async deletePost(id: string): Promise<boolean> {
    return this.posts.delete(id);
  }

  async getAllPosts(filters: any = {}): Promise<{ posts: Post[], total: number }> {
    let posts = Array.from(this.posts.values());
    
    if (filters.status) {
      posts = posts.filter(post => post.status === filters.status);
    }
    
    if (filters.authorId) {
      posts = posts.filter(post => post.authorId === filters.authorId);
    }
    
    if (filters.search) {
      const search = filters.search.toLowerCase();
      posts = posts.filter(post => 
        post.title.toLowerCase().includes(search) ||
        (post.content && post.content.toLowerCase().includes(search)) ||
        (post.excerpt && post.excerpt.toLowerCase().includes(search))
      );
    }

    const total = posts.length;
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    
    posts = posts.slice(skip, skip + limit).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    
    return { posts, total };
  }

  async incrementPostViews(id: string): Promise<void> {
    const post = this.posts.get(id);
    if (post) {
      post.views = (post.views || 0) + 1;
      this.posts.set(id, post);
    }
  }

  // Page methods
  async getPage(id: string): Promise<Page | undefined> {
    return this.pages.get(id);
  }

  async getPageBySlug(slug: string): Promise<Page | undefined> {
    return Array.from(this.pages.values()).find(page => page.slug === slug);
  }

  async createPage(insertPage: InsertPage): Promise<Page> {
    const page: Page = {
      ...insertPage,
      id: randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.pages.set(page.id, page);
    return page;
  }

  async updatePage(id: string, updateData: Partial<InsertPage>): Promise<Page | undefined> {
    const page = this.pages.get(id);
    if (!page) return undefined;

    const updatedPage = {
      ...page,
      ...updateData,
      updatedAt: new Date(),
    };
    this.pages.set(id, updatedPage);
    return updatedPage;
  }

  async deletePage(id: string): Promise<boolean> {
    return this.pages.delete(id);
  }

  async getAllPages(filters: any = {}): Promise<{ pages: Page[], total: number }> {
    let pages = Array.from(this.pages.values());
    
    if (filters.status) {
      pages = pages.filter(page => page.status === filters.status);
    }
    
    if (filters.search) {
      const search = filters.search.toLowerCase();
      pages = pages.filter(page => 
        page.title.toLowerCase().includes(search) ||
        (page.content && page.content.toLowerCase().includes(search))
      );
    }

    const total = pages.length;
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    
    pages = pages.slice(skip, skip + limit);
    
    return { pages, total };
  }

  // Media methods
  async getMedia(id: string): Promise<Media | undefined> {
    return this.media.get(id);
  }

  async createMedia(insertMedia: InsertMedia): Promise<Media> {
    const media: Media = {
      ...insertMedia,
      id: randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.media.set(media.id, media);
    return media;
  }

  async updateMedia(id: string, updateData: Partial<InsertMedia>): Promise<Media | undefined> {
    const media = this.media.get(id);
    if (!media) return undefined;

    const updatedMedia = {
      ...media,
      ...updateData,
      updatedAt: new Date(),
    };
    this.media.set(id, updatedMedia);
    return updatedMedia;
  }

  async deleteMedia(id: string): Promise<boolean> {
    return this.media.delete(id);
  }

  async getAllMedia(filters: any = {}): Promise<{ media: Media[], total: number }> {
    let media = Array.from(this.media.values());
    
    if (filters.type) {
      media = media.filter(m => m.type === filters.type);
    }
    
    if (filters.search) {
      const search = filters.search.toLowerCase();
      media = media.filter(m => 
        m.originalName.toLowerCase().includes(search) ||
        (m.alt && m.alt.toLowerCase().includes(search))
      );
    }

    const total = media.length;
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    
    media = media.slice(skip, skip + limit);
    
    return { media, total };
  }
}

export const storage = new MemStorage();

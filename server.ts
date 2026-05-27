import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import Stripe from "stripe";
import dotenv from "dotenv";
import { User, AppAccount, NotificationLog, Transaction, AppCategory } from "./src/types.js";

dotenv.config();

const app = express();
const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "db.json");

app.use(express.json());

// Lazy-loaded Stripe initialization
let stripeClient: Stripe | null = null;
function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key === "MY_STRIPE_SECRET_KEY" || key === "") {
    return null;
  }
  if (!stripeClient) {
    stripeClient = new Stripe(key, {
      apiVersion: "2025-01-27.acacia" as any,
    });
  }
  return stripeClient;
}

// Ensure database file exists and pre-populate with rich sample data so the dashboard is visually striking instantly!
function initDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    const today = new Date();
    
    // Sample Users
    const sampleUsers: User[] = [
      {
        id: "demo-user-1",
        email: "demo@example.com",
        name: "Nguyễn Văn Demo",
        role: "user",
        platformPlan: "Premium",
        planInterval: "monthly",
        planStatus: "active",
        registeredAt: new Date(today.getTime() - 45 * 24 * 3600 * 1000).toISOString(),
        nextRenewalDate: new Date(today.getTime() + 15 * 24 * 3600 * 1000).toISOString().split('T')[0]
      },
      {
        id: "demo-admin-1",
        email: "admin@example.com",
        name: "Quản trị viên SaaS",
        role: "admin",
        platformPlan: "Enterprise",
        planInterval: "yearly",
        planStatus: "active",
        registeredAt: new Date(today.getTime() - 120 * 24 * 3600 * 1000).toISOString(),
        nextRenewalDate: new Date(today.getTime() + 245 * 24 * 3600 * 1000).toISOString().split('T')[0]
      },
      {
        id: "demo-user-2",
        email: "tranxuanbangnd99@gmail.com", // Pre-loaded registered developer
        name: "Trần Xuân Bằng",
        role: "admin",
        platformPlan: "Enterprise",
        planInterval: "monthly",
        planStatus: "active",
        registeredAt: new Date(today.getTime() - 10 * 24 * 3600 * 1000).toISOString(),
        nextRenewalDate: new Date(today.getTime() + 20 * 24 * 3600 * 1000).toISOString().split('T')[0]
      }
    ];

    // Seed App Accounts for "demo-user-1" (external subscriptions they pay for)
    const sampleAppAccounts: AppAccount[] = [
      {
        id: "app-1",
        userId: "demo-user-1",
        appName: "Netflix Pro",
        accountEmail: "netflix.family@gmail.com",
        category: "Entertainment",
        cost: 15.49,
        interval: "monthly",
        status: "active",
        autoRenew: true,
        nextBillingDate: new Date(today.getTime() + 3 * 24 * 3600 * 1000).toISOString().split('T')[0], // 3 days remaining (triggers reminder soon)
        createdAt: new Date().toISOString(),
        notes: "Shared account with family",
        serviceUrl: "https://www.netflix.com",
        accountsList: [
          {
            id: "acc-net-1",
            emailOrUsername: "netflix.family@gmail.com",
            password: "NetflixFamilyPassword123!",
            cookie: "NetflixId_Cookie_abc123xyz",
            apiToken: "",
            notes: "Gói gia đình dùng chung phòng khách",
            isForSale: true,
            price: 4.50,
            status: "sold",
            buyerName: "Nguyễn Tuấn Lâm",
            buyerEmail: "lam.tuan@gmail.com",
            buyerPhone: "0912345678",
            startDate: new Date(today.getTime() - 25 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
            salesNotes: "Đại lý Zalo bàn giao trực tiếp"
          },
          {
            id: "acc-net-2",
            emailOrUsername: "netflix.kids@gmail.com",
            password: "KidsFunPass99",
            cookie: "",
            apiToken: "",
            notes: "Nhập mã PIN '1202' khi truy cập",
            isForSale: true,
            price: 4.50,
            status: "available"
          },
          {
            id: "acc-net-3",
            emailOrUsername: "netflix.laptop@gmail.com",
            password: "LaptopUser88!",
            cookie: "",
            apiToken: "",
            notes: "Hết hạn nhắc gia hạn trước 24h",
            isForSale: true,
            price: 4.50,
            status: "sold",
            buyerName: "Phạm Hồng Ngọc",
            buyerEmail: "ngoc.ruby@gmail.com",
            buyerPhone: "0987654321",
            startDate: new Date(today.getTime() - 29 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 1 * 24 * 3600 * 1000).toISOString().split('T')[0], // Sắp quá hạn
            salesNotes: "Hết hạn nhắc gia hạn trước 24h"
          }
        ],
        isForSale: true,
        salesHistory: [
          {
            id: "sale-net-1",
            slotId: "acc-net-1",
            slotName: "netflix.family@gmail.com",
            buyerName: "Nguyễn Tuấn Lâm",
            buyerEmail: "lam.tuan@gmail.com",
            buyerPhone: "0912345678",
            price: 4.50,
            startDate: new Date(today.getTime() - 25 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
            soldAt: new Date(today.getTime() - 25 * 24 * 3600 * 1000).toISOString()
          },
          {
            id: "sale-net-2",
            slotId: "acc-net-3",
            slotName: "netflix.laptop@gmail.com",
            buyerName: "Phạm Hồng Ngọc",
            buyerEmail: "ngoc.ruby@gmail.com",
            buyerPhone: "0987654321",
            price: 4.50,
            startDate: new Date(today.getTime() - 29 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 1 * 24 * 3600 * 1000).toISOString().split('T')[0],
            soldAt: new Date(today.getTime() - 29 * 24 * 3600 * 1000).toISOString()
          }
        ]
      },
      {
        id: "app-2",
        userId: "demo-user-1",
        appName: "Spotify Duo",
        accountEmail: "spotify.tunes@gmail.com",
        category: "Entertainment",
        cost: 10.99,
        interval: "monthly",
        status: "active",
        autoRenew: true,
        nextBillingDate: new Date(today.getTime() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0], // Just renewed yesterday
        createdAt: new Date().toISOString(),
        notes: "Music streaming",
        serviceUrl: "https://www.spotify.com",
        accountsList: [
          {
            id: "acc-spot-1",
            emailOrUsername: "spotify.tunes1@gmail.com",
            password: "SpotifySecureTunes1",
            cookie: "",
            apiToken: "",
            notes: "Premium Duo Slot 1",
            isForSale: true,
            price: 3.00,
            status: "sold",
            buyerName: "Trần Thế Vinh",
            buyerEmail: "vinh.tt@zalo.vn",
            buyerPhone: "0909555123",
            startDate: new Date(today.getTime() - 10 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 20 * 24 * 3600 * 1000).toISOString().split('T')[0],
            salesNotes: "Nhóm gia đình liên kết"
          },
          {
            id: "acc-spot-2",
            emailOrUsername: "spotify.tunes2@gmail.com",
            password: "SpotifySecureTunes2",
            cookie: "",
            apiToken: "",
            notes: "Link gia nhập tự động qua mail",
            isForSale: true,
            price: 3.00,
            status: "available"
          }
        ],
        isForSale: true,
        salesHistory: [
          {
            id: "sale-spot-1",
            slotId: "acc-spot-1",
            slotName: "spotify.tunes1@gmail.com",
            buyerName: "Trần Thế Vinh",
            buyerEmail: "vinh.tt@zalo.vn",
            buyerPhone: "0909555123",
            price: 3.00,
            startDate: new Date(today.getTime() - 10 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 20 * 24 * 3600 * 1000).toISOString().split('T')[0],
            soldAt: new Date(today.getTime() - 10 * 24 * 3600 * 1000).toISOString()
          }
        ]
      },
      {
        id: "app-3",
        userId: "demo-user-1",
        appName: "ChatGPT Plus",
        accountEmail: "demo@example.com",
        category: "Productivity",
        cost: 20.00,
        interval: "monthly",
        status: "active",
        autoRenew: true,
        nextBillingDate: new Date(today.getTime() + 12 * 24 * 3600 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        serviceUrl: "https://chatgpt.com",
        accountsList: [
          {
            id: "acc-gpt-1",
            emailOrUsername: "gpt-user-vip@example.com",
            password: "ChatGPTPlusSecret1",
            cookie: "chat_token=xyz123",
            apiToken: "sk-proj-Y0uRApIKeYg0esH3r3AndHeR3",
            notes: "Xóa lịch sử khi hết hạn",
            isForSale: true,
            price: 12.00,
            status: "sold",
            buyerName: "Nguyễn Văn Đạt",
            buyerEmail: "dat.developer@gmail.com",
            buyerPhone: "0934888123",
            startDate: new Date(today.getTime() - 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 25 * 24 * 3600 * 1000).toISOString().split('T')[0],
            salesNotes: "Dùng chung qua proxy an toàn"
          },
          {
            id: "acc-gpt-2",
            emailOrUsername: "gpt-user-normal@example.com",
            password: "ChatGPTPlusSecret2",
            cookie: "",
            apiToken: "",
            notes: "Hỗ trợ 1 đổi 1",
            isForSale: true,
            price: 12.00,
            status: "available"
          }
        ],
        isForSale: true,
        salesHistory: [
          {
            id: "sale-gpt-1",
            slotId: "acc-gpt-1",
            slotName: "gpt-user-vip@example.com",
            buyerName: "Nguyễn Văn Đạt",
            buyerEmail: "dat.developer@gmail.com",
            buyerPhone: "0934888123",
            price: 12.00,
            startDate: new Date(today.getTime() - 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
            endDate: new Date(today.getTime() + 25 * 24 * 3600 * 1000).toISOString().split('T')[0],
            soldAt: new Date(today.getTime() - 5 * 24 * 3600 * 1000).toISOString()
          }
        ]
      },
      {
        id: "app-4",
        userId: "demo-user-1",
        appName: "AWS Lightsail VPS",
        accountEmail: "aws.cloud@example.com",
        category: "Development",
        cost: 45.00,
        interval: "quarterly",
        status: "active",
        autoRenew: true,
        nextBillingDate: new Date(today.getTime() + 18 * 24 * 3600 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        serviceUrl: "https://aws.amazon.com",
        accountsList: [
          {
            id: "acc-aws-1",
            emailOrUsername: "aws.cloud@example.com",
            password: "AWSMasterConsole2026",
            cookie: "",
            apiToken: "AKIAIOSFODNN7EXAMPLE",
            notes: "Truy cập Lightsail root"
          }
        ]
      },
      {
        id: "app-5",
        userId: "demo-user-1",
        appName: "Canva Design",
        accountEmail: "canva.draw@example.com",
        category: "Utilities",
        cost: 119.99,
        interval: "yearly",
        status: "active",
        autoRenew: false,
        nextBillingDate: new Date(today.getTime() + 45 * 24 * 3600 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        serviceUrl: "https://www.canva.com",
        accountsList: [
          {
            id: "acc-can-1",
            emailOrUsername: "canva.draw@example.com",
            password: "CanvaCreativeFlow88",
            cookie: "canva_session_token=xyz123",
            apiToken: "",
            notes: "Tài khoản Pro của Designer"
          }
        ]
      }
    ];

    // Seed historical Platform Transactions (others users registering/renewing on our platform)
    const sampleTransactions: Transaction[] = [
      {
        id: "tx-1",
        userId: "demo-user-1",
        userName: "Nguyễn Văn Demo",
        userEmail: "demo@example.com",
        planName: "Premium",
        amount: 30,
        interval: "monthly",
        status: "success",
        stripePaymentId: "ch_sim_827f31j2h8a91g",
        createdAt: new Date(today.getTime() - 15 * 24 * 3600 * 1000).toISOString()
      },
      {
        id: "tx-2",
        userId: "user-abc",
        userName: "Khách hàng Minh Anh",
        userEmail: "minhanh@gmail.com",
        planName: "Basic",
        amount: 15,
        interval: "monthly",
        status: "success",
        stripePaymentId: "ch_sim_2i1n1j092n83f",
        createdAt: new Date(today.getTime() - 12 * 24 * 3600 * 1000).toISOString()
      },
      {
        id: "tx-3",
        userId: "user-xyz",
        userName: "Vũ Hải Đăng",
        userEmail: "haidang@corp.vn",
        planName: "Enterprise",
        amount: 600,
        interval: "yearly",
        status: "success",
        stripePaymentId: "ch_sim_581nf83n91hda8",
        createdAt: new Date(today.getTime() - 8 * 24 * 3600 * 1000).toISOString()
      },
      {
        id: "tx-4",
        userId: "user-qrs",
        userName: "Phạm Thảo Vy",
        userEmail: "thaovy.designer@gmail.com",
        planName: "Premium",
        amount: 79,
        interval: "quarterly",
        status: "success",
        stripePaymentId: "ch_sim_7v1j82b137f8z0",
        createdAt: new Date(today.getTime() - 3 * 24 * 3600 * 1000).toISOString()
      }
    ];

    // Sample Notification Logs
    const sampleNotifications: NotificationLog[] = [
      {
        id: "notif-1",
        userId: "demo-user-1",
        appName: "Netflix Pro",
        type: "email",
        title: "Sắp đến ngày gia hạn Netflix Pro (3 ngày nữa)",
        message: "Hệ thống tự động nhắc nhở: Gói đăng ký Netflix Pro của bạn (15.49 USD) sẽ tự động gia hạn vào ngày " + new Date(today.getTime() + 3 * 24 * 3600 * 1000).toLocaleDateString() + ". Vui lòng duy trì đủ số dư tài khoản thanh toán.",
        sentAt: new Date().toISOString(),
        billingDate: new Date(today.getTime() + 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
        read: false
      },
      {
        id: "notif-2",
        userId: "demo-user-1",
        appName: "Spotify Duo",
        type: "email",
        title: "Nhắc nhở gia hạn thành công Spotify Duo",
        message: "Gói đăng ký Spotify Duo (10.99 USD) đã được gia hạn thành công tự động vào ngày hôm qua. Cảm ơn bạn đã lựa chọn dịch vụ.",
        sentAt: new Date(today.getTime() - 1 * 24 * 3600 * 1000).toISOString(),
        billingDate: new Date(today.getTime() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0],
        read: true
      }
    ];

    fs.writeFileSync(DB_PATH, JSON.stringify({
      users: sampleUsers,
      appAccounts: sampleAppAccounts,
      transactions: sampleTransactions,
      notifications: sampleNotifications
    }, null, 2));
  }
}

initDatabase();

// Helper functions for file DB
function readDB() {
  initDatabase();
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

function writeDB(data: any) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Base Middleware for Authentication inside sandbox context
// We extract token from Authorization header (Bearer <userId> or Bearer demo-user-1)
function getAuthUser(req: express.Request): User | null {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.split(" ")[1];
  if (!token) return null;

  const db = readDB();
  const user = db.users.find((u: any) => u.id === token || u.email === token);
  return user || null;
}

// Auth APIs
app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: "Missing name or email" });
  }

  const db = readDB();
  const existing = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: "Email already registered" });
  }

  const today = new Date();
  const newUser: User = {
    id: "user_" + Math.random().toString(36).substr(2, 9),
    email,
    name,
    role: "user",
    platformPlan: "Free",
    planInterval: "monthly",
    planStatus: "unpaid",
    registeredAt: today.toISOString(),
  };

  db.users.push(newUser);
  writeDB(db);

  res.json({ user: newUser, token: newUser.id });
});

app.post("/api/auth/login", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Please input an email address" });
  }

  const db = readDB();
  let user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user) {
    // Dynamically auto-create a user on request to make onboarding smooth
    const today = new Date();
    user = {
      id: "user_" + Math.random().toString(36).substr(2, 9),
      email: email.toLowerCase(),
      name: email.split("@")[0].toUpperCase(),
      role: email.startsWith("admin") ? "admin" : "user",
      platformPlan: "Free",
      planInterval: "monthly",
      planStatus: "unpaid",
      registeredAt: today.toISOString(),
    };
    db.users.push(user);
    writeDB(db);
  }

  res.json({ user, token: user.id });
});

app.get("/api/auth/me", (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  res.json({ user });
});

// App Subscriptions Accounts
app.get("/api/apps", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const db = readDB();
  const userApps = db.appAccounts.filter((a: any) => a.userId === user.id);
  res.json(userApps);
});

app.post("/api/apps", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { appName, accountEmail, category, cost, interval, nextBillingDate, notes, autoRenew, serviceUrl, accountsList } = req.body;
  if (!appName || !category || cost === undefined || !interval || !nextBillingDate) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const db = readDB();
  const newApp: AppAccount = {
    id: "app_" + Math.random().toString(36).substr(2, 9),
    userId: user.id,
    appName,
    accountEmail: accountEmail || user.email,
    category: category as AppCategory,
    cost: parseFloat(cost),
    interval,
    status: "active",
    autoRenew: autoRenew !== undefined ? autoRenew : true,
    nextBillingDate,
    notes,
    createdAt: new Date().toISOString(),
    serviceUrl: serviceUrl || "",
    accountsList: accountsList || []
  };

  db.appAccounts.push(newApp);
  writeDB(db);

  res.json(newApp);
});

app.put("/api/apps/:id", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { id } = req.params;
  const db = readDB();
  const itemIndex = db.appAccounts.findIndex((a: any) => a.id === id && a.userId === user.id);
  if (itemIndex === -1) {
    return res.status(404).json({ error: "Application account not found" });
  }

  const existing = db.appAccounts[itemIndex];

  // Track removed accounts to support back-up (Requirement 5)
  if (req.body.accountsList && Array.isArray(req.body.accountsList)) {
    db.backupAppAccounts = db.backupAppAccounts || [];
    const oldList = existing.accountsList || [];
    const newList = req.body.accountsList;
    
    // Find items in oldList that are not in newList
    const deletedItems = oldList.filter((oldItem: any) => !newList.some((newItem: any) => newItem.id === oldItem.id));
    
    deletedItems.forEach((deletedSub: any) => {
      // Check if this sub-account isn't already backed up
      if (!db.backupAppAccounts.some((b: any) => b.id === deletedSub.id)) {
        db.backupAppAccounts.push({
          id: deletedSub.id,
          userId: user.id,
          parentAppId: existing.id,
          isSubAccountBackup: true,
          appName: `${existing.appName} • TK con: ${deletedSub.emailOrUsername}`,
          category: existing.category,
          accountEmail: deletedSub.emailOrUsername,
          cost: deletedSub.price || 0,
          deletedAt: new Date().toISOString(),
          subAccountData: deletedSub
        });
      }
    });
  }

  const updated = {
    ...existing,
    ...req.body,
    // prevent field injection/override bypasses
    id: existing.id,
    userId: existing.userId,
    createdAt: existing.createdAt
  };

  db.appAccounts[itemIndex] = updated;
  writeDB(db);
  res.json(updated);
});

app.delete("/api/apps/:id", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { id } = req.params;
  const db = readDB();
  db.backupAppAccounts = db.backupAppAccounts || [];

  const appItem = db.appAccounts.find((a: any) => a.id === id && a.userId === user.id);
  if (!appItem) {
    return res.status(404).json({ error: "Account app not found" });
  }

  // YÊU CẦU: Không thể xóa tài khoản ứng dụng khi đang bật kinh doanh và có chứa các tài khoán lẻ/sỉ hoạt động
  if (appItem.isForSale && appItem.accountsList && appItem.accountsList.length > 0) {
    return res.status(400).json({ error: "Không thể xóa tài khoản ứng dụng khi đang bật kinh doanh và có tài trợ bán sỉ/lẻ. Vui lòng tắt kinh doanh trước khi xóa!" });
  }

  // Backup before deleting
  const deletedItem = {
    ...appItem,
    deletedAt: new Date().toISOString()
  };
  db.backupAppAccounts.push(deletedItem);

  // Remove from main list
  db.appAccounts = db.appAccounts.filter((a: any) => !(a.id === id && a.userId === user.id));

  writeDB(db);
  res.json({ success: true, message: "Subscription account moved to backup successfully", backupItem: deletedItem });
});

// Backup & Restore APIs
app.get("/api/backup", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const db = readDB();
  db.backupAppAccounts = db.backupAppAccounts || [];
  const userBackups = db.backupAppAccounts.filter((a: any) => a.userId === user.id);
  res.json(userBackups);
});

app.post("/api/backup/:id/restore", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { id } = req.params;
  const db = readDB();
  db.backupAppAccounts = db.backupAppAccounts || [];

  const backupIndex = db.backupAppAccounts.findIndex((a: any) => a.id === id && a.userId === user.id);
  if (backupIndex === -1) {
    return res.status(404).json({ error: "Không tìm thấy bản sao lưu" });
  }

  const restoredItem = db.backupAppAccounts[backupIndex];

  if (restoredItem.isSubAccountBackup) {
    // Restore deleted sub-account/slot back to parent
    const parentAppIndex = db.appAccounts.findIndex((a: any) => a.id === restoredItem.parentAppId && a.userId === user.id);
    if (parentAppIndex === -1) {
      return res.status(400).json({ error: "Dịch vụ ứng dụng cha của tài khoản lẻ này không tồn tại / đã bị xóa vĩnh viễn. Hãy khôi phục hoặc tạo lại dịch vụ đó trước." });
    }
    const parent = db.appAccounts[parentAppIndex];
    parent.accountsList = parent.accountsList || [];
    
    // Check duplication
    if (!parent.accountsList.some((slot: any) => slot.id === restoredItem.subAccountData.id)) {
      parent.accountsList.push(restoredItem.subAccountData);
    }
    db.appAccounts[parentAppIndex] = parent;
  } else {
    // Remove deletedAt field
    delete restoredItem.deletedAt;
    // Add back to appAccounts
    db.appAccounts = db.appAccounts || [];
    db.appAccounts.push(restoredItem);
  }

  // Remove from backupAppAccounts
  db.backupAppAccounts.splice(backupIndex, 1);

  writeDB(db);
  res.json({ success: true, message: "Khôi phục tài khoản thành công!", item: restoredItem });
});

app.delete("/api/backup/:id", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { id } = req.params;
  const db = readDB();
  db.backupAppAccounts = db.backupAppAccounts || [];

  const initialLen = db.backupAppAccounts.length;
  db.backupAppAccounts = db.backupAppAccounts.filter((a: any) => !(a.id === id && a.userId === user.id));

  if (db.backupAppAccounts.length === initialLen) {
    return res.status(404).json({ error: "Không tìm thấy bản sao lưu để xóa" });
  }

  writeDB(db);
  res.json({ success: true, message: "Xóa vĩnh viễn khỏi bản sao lưu thành công (Không thể khôi phục)" });
});

app.post("/api/backup/import", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const importedList = req.body;
  if (!Array.isArray(importedList)) {
    return res.status(400).json({ error: "Dữ liệu không hợp lệ. Vui lòng gửi một mảng các bản sao lưu." });
  }

  const db = readDB();
  db.backupAppAccounts = db.backupAppAccounts || [];

  let addedCount = 0;
  let updatedCount = 0;

  for (const item of importedList) {
    if (!item.appName || !item.id) {
      continue; // Skip invalid entries
    }

    // Force current user's id & safe defaults
    const sanitizedItem = {
      ...item,
      userId: user.id,
      deletedAt: item.deletedAt || new Date().toISOString()
    };

    const existingIndex = db.backupAppAccounts.findIndex((b: any) => b.id === sanitizedItem.id && b.userId === user.id);
    if (existingIndex !== -1) {
      db.backupAppAccounts[existingIndex] = sanitizedItem;
      updatedCount++;
    } else {
      db.backupAppAccounts.push(sanitizedItem);
      addedCount++;
    }
  }

  writeDB(db);
  res.json({
    success: true,
    message: `Nhập bản sao lưu thành công! Đã thêm ${addedCount} và cập nhật ${updatedCount} bản sao lưu.`,
    addedCount,
    updatedCount
  });
});

// Reminder & Notifications APIs
app.get("/api/notifications", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const db = readDB();
  const logs = db.notifications.filter((n: any) => n.userId === user.id);
  res.json(logs);
});

app.post("/api/notifications/read-all", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const db = readDB();
  db.notifications.forEach((n: any) => {
    if (n.userId === user.id) n.read = true;
  });
  writeDB(db);
  res.json({ success: true });
});

// Simulation of standard check interval: trigger email/app alerts for renewals due in the next 3 days
app.post("/api/notifications/simulate-renewal-check", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const db = readDB();
  const userApps = db.appAccounts.filter((a: any) => a.userId === user.id);
  const newlyCreated: NotificationLog[] = [];
  const today = new Date();
  
  userApps.forEach((appItem: AppAccount) => {
    const billDate = new Date(appItem.nextBillingDate);
    const diffTime = billDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // If due in the next 3 days, and notification not sent for this billing anniversary yet
    if (diffDays >= 0 && diffDays <= 3) {
      // Check if alert already logged for this next billing anniversary
      const sentAlready = db.notifications.some((n: any) => {
        return n.userId === user.id && 
               n.appName === appItem.appName && 
               n.billingDate === appItem.nextBillingDate;
      });

      if (!sentAlready) {
        const messageStr = `Hệ thống nhắc nhở tự động: Tài khoản ${appItem.appName} (với email đăng ký: ${appItem.accountEmail}) sắp đến hạn thanh toán ${appItem.cost} USD. Ngày thanh toán dự kiến là ${appItem.nextBillingDate}. Vui lòng chuẩn bị nguồn tài chính gia hạn.`;

        const newLog: NotificationLog = {
          id: "notif_" + Math.random().toString(36).substr(2, 9),
          userId: user.id,
          appName: appItem.appName,
          type: "email",
          title: `[Nhắc gia hạn] Tài khoản ${appItem.appName} còn lại ${diffDays} ngày!`,
          message: messageStr,
          sentAt: new Date().toISOString(),
          billingDate: appItem.nextBillingDate,
          read: false
        };

        newlyCreated.push(newLog);
        db.notifications.unshift(newLog);
      }
    }
  });

  if (newlyCreated.length > 0) {
    writeDB(db);
  }

  res.json({
    checked: userApps.length,
    triggeredCount: newlyCreated.length,
    newAlerts: newlyCreated
  });
});

// Interactive Simulators for Automatic Renewal Payments!
app.post("/api/notifications/simulate-auto-renew", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const db = readDB();
  const userApps = db.appAccounts.filter((a: any) => a.userId === user.id);
  const renewedApps: string[] = [];
  const today = new Date();

  db.appAccounts.forEach((appItem: any) => {
    if (appItem.userId !== user.id) return;
    
    const billDate = new Date(appItem.nextBillingDate);
    // If billing date is on or before today
    if (billDate <= today) {
      if (appItem.autoRenew) {
        // Increment billing date based on interval
        const nextDate = new Date(billDate);
        if (appItem.interval === "daily") {
          nextDate.setDate(nextDate.getDate() + 1);
        } else if (appItem.interval === "lifetime") {
          nextDate.setFullYear(nextDate.getFullYear() + 99); // lifetime never expires
        } else if (appItem.interval === "monthly") {
          nextDate.setMonth(nextDate.getMonth() + 1);
        } else if (appItem.interval === "quarterly") {
          nextDate.setMonth(nextDate.getMonth() + 3);
        } else if (appItem.interval === "yearly") {
          nextDate.setFullYear(nextDate.getFullYear() + 1);
        } else {
          const matchDays = appItem.interval.match(/(\d+)\s*(ngày|day)/i);
          const matchMonths = appItem.interval.match(/(\d+)\s*(tháng|month)/i);
          if (matchDays) {
            nextDate.setDate(nextDate.getDate() + parseInt(matchDays[1]));
          } else if (matchMonths) {
            nextDate.setMonth(nextDate.getMonth() + parseInt(matchMonths[1]));
          } else {
            nextDate.setMonth(nextDate.getMonth() + 1); // default fallback
          }
        }

        appItem.nextBillingDate = nextDate.toISOString().split('T')[0];
        renewedApps.push(appItem.appName);

        // Generate Invoice and Notification
        const successLog: NotificationLog = {
          id: "notif_" + Math.random().toString(36).substr(2, 9),
          userId: user.id,
          appName: appItem.appName,
          type: "email",
          title: `[Gia hạn thành công] Tự động thanh toán dịch vụ ${appItem.appName}`,
          message: `Hệ thống đã tự động gia hạn thành công dịch vụ ${appItem.appName} với số tiền ${appItem.cost} USD. Kỳ thanh toán tiếp theo: ${appItem.nextBillingDate}.`,
          sentAt: new Date().toISOString(),
          billingDate: appItem.nextBillingDate,
          read: false
        };
        db.notifications.unshift(successLog);

        // Add to global transactions simulating platform invoice logic (or custom billing log)
        const fakeTx: Transaction = {
          id: "tx_" + Math.random().toString(36).substr(2, 9),
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          planName: `Gia hạn ${appItem.appName}`,
          amount: appItem.cost,
          interval: appItem.interval,
          status: "success",
          stripePaymentId: "ch_auto_" + Math.random().toString(36).substr(2, 10),
          createdAt: new Date().toISOString()
        };
        db.transactions.unshift(fakeTx);
      } else {
        // Mark as expired if autoRenew is false
        appItem.status = "expired";
      }
    }
  });

  if (renewedApps.length > 0) {
    writeDB(db);
  }

  res.json({
    renewedApps,
    message: renewedApps.length > 0 
      ? `Đã thực hiện gia hạn tự động cho ${renewedApps.length} dịch vụ.` 
      : "Không có dịch vụ nào quá hạn cần gia hạn tự động."
  });
});

// Global SaaS Admin revenue statistics & real-time analytics
app.get("/api/admin/revenue-stats", (req, res) => {
  const db = readDB();

  // Metrics calculation
  const totalSubscribers = db.users.filter((u: any) => u.platformPlan !== "Free").length;
  
  // Calculate MRR (Monthly Recurring Revenue)
  let mrr = 0;
  db.users.forEach((u: any) => {
    if (u.planStatus !== "active") return;
    
    // Approximate plan rates in dollars
    let cost = 0;
    if (u.platformPlan === "Basic") cost = 15;
    else if (u.platformPlan === "Premium") cost = 30;
    else if (u.platformPlan === "Enterprise") cost = 75;

    if (u.planInterval === "monthly") {
      mrr += cost;
    } else if (u.planInterval === "quarterly") {
      mrr += (cost / 3);
    } else if (u.planInterval === "yearly") {
      mrr += (cost / 12);
    }
  });

  const totalRevenue = db.transactions
    .filter((tx: any) => tx.status === "success")
    .reduce((sum: number, tx: any) => sum + tx.amount, 0);

  // Growth Chart approximation
  const growthData = [
    { name: "Tháng 1", revenue: 450, subscribers: 12 },
    { name: "Tháng 2", revenue: 800, subscribers: 18 },
    { name: "Tháng 3", revenue: 1350, subscribers: 25 },
    { name: "Tháng 4", revenue: 2100, subscribers: 38 },
    { name: "Tháng 5", revenue: Math.round(totalRevenue), subscribers: db.users.length }
  ];

  res.json({
    totalSubscribers,
    mrr: parseFloat(mrr.toFixed(2)),
    totalRevenue,
    growthData,
    transactions: db.transactions.slice(0, 20), // Return recent 20
    users: db.users.map((u: any) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      platformPlan: u.platformPlan,
      planInterval: u.planInterval,
      planStatus: u.planStatus,
      registeredAt: u.registeredAt
    }))
  });
});

// App Expense Stats for individual users
app.get("/api/user/expense-stats", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const db = readDB();
  const userApps = db.appAccounts.filter((a: any) => a.userId === user.id);

  let totalMonthlyExpenses = 0;
  let upcomingPaymentsCount = 0;
  
  const categoryBreakdown: Record<AppCategory, number> = {
    "Entertainment": 0,
    "Productivity": 0,
    "Development": 0,
    "Utilities": 0,
    "SaaS": 0,
    "Other": 0
  };

  const today = new Date();
  userApps.forEach((appItem: AppAccount) => {
    let monthlyEquivalentCost = appItem.cost;
    if (appItem.interval === "quarterly") {
      monthlyEquivalentCost = appItem.cost / 3;
    } else if (appItem.interval === "yearly") {
      monthlyEquivalentCost = appItem.cost / 12;
    }

    if (appItem.status === "active" || appItem.status === "renewing") {
      totalMonthlyExpenses += monthlyEquivalentCost;
      categoryBreakdown[appItem.category] += monthlyEquivalentCost;
    }

    const billDate = new Date(appItem.nextBillingDate);
    const diffTime = billDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays >= 0 && diffDays <= 7) {
      upcomingPaymentsCount++;
    }
  });

  const timelineData = userApps
    .map((appItem: any) => ({
      appName: appItem.appName,
      cost: appItem.cost,
      nextBillingDate: appItem.nextBillingDate,
      daysRemaining: Math.ceil((new Date(appItem.nextBillingDate).getTime() - today.getTime()) / (1000 * 300 * 12 * 24)) // Simple day counting
    }))
    .sort((a, b) => new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime());

  res.json({
    totalMonthlyExpenses: parseFloat(totalMonthlyExpenses.toFixed(2)),
    activeAccountsCount: userApps.filter(a => a.status === 'active').length,
    upcomingPaymentsCount,
    categoryBreakdown: Object.keys(categoryBreakdown).map(k => ({
      name: k,
      value: parseFloat((categoryBreakdown[k as AppCategory]).toFixed(2))
    })).filter(item => item.value > 0),
    timeline: timelineData
  });
});

// Stripe Checkout Session Integration
app.post("/api/stripe/checkout", async (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { planName, interval, amount } = req.body;
  if (!planName || !interval || !amount) {
    return res.status(400).json({ error: "Missing plan details" });
  }

  const appUrl = process.env.APP_URL || `https://localhost:3000`;
  const stripe = getStripe();

  if (stripe) {
    try {
      // Real Stripe Checkout Integration
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: `Subscription: ${planName} (Platform Premium)`,
                description: `Hệ thống quản lý tài khoản đăng ký - ${interval === 'monthly' ? 'Tháng' : interval === 'quarterly' ? 'Quý' : 'Năm'}`,
              },
              unit_amount: Math.round(amount * 100), // convert to cents
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}?payment_status=success&plan=${planName}&interval=${interval}&amount=${amount}`,
        cancel_url: `${appUrl}?payment_status=cancel`,
        customer_email: user.email,
        metadata: {
          userId: user.id,
          planName,
          interval,
        },
      });

      return res.json({ id: session.id, url: session.url, mode: "real" });
    } catch (err: any) {
      console.error("Stripe session creation error: ", err);
      // Return beautiful sandbox fallback details with explanation
      return res.status(500).json({ 
        error: "Cannot create Stripe session. Entering dynamic sandbox simulation instead.", 
        details: err.message 
      });
    }
  } else {
    // Elegant simulation flow if Stripe credentials are missing from .env
    // This allows frictionless testing instantly while fully documenting how Stripe fits in!
    const sandboxSessionId = "stripe_sandbox_session_" + Math.random().toString(36).substr(2, 9);
    const sandboxUrl = `${appUrl}?payment_status=success&plan=${planName}&interval=${interval}&amount=${amount}&simulated=true`;

    return res.json({
      id: sandboxSessionId,
      url: sandboxUrl,
      mode: "sandbox",
      message: "STRIPE_SECRET_KEY is not defined. Using high-fidelity instant sandbox simulation."
    });
  }
});

// Update plan on successful payment webhook or sandbox return callback
app.post("/api/stripe/complete-payment", (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { planName, interval, amount, transactionId } = req.body;
  if (!planName || !interval || !amount) {
    return res.status(400).json({ error: "Missing transaction parameters" });
  }

  const db = readDB();
  const userIndex = db.users.findIndex((u: any) => u.id === user.id);
  if (userIndex === -1) return res.status(404).json({ error: "User not found" });

  const renewalDays = interval === 'monthly' ? 30 : interval === 'quarterly' ? 90 : 365;
  const nextRenewal = new Date();
  nextRenewal.setDate(nextRenewal.getDate() + renewalDays);

  // Update user in db
  db.users[userIndex].platformPlan = planName;
  db.users[userIndex].planInterval = interval;
  db.users[userIndex].planStatus = "active";
  db.users[userIndex].nextRenewalDate = nextRenewal.toISOString().split('T')[0];

  // Log Platform Transaction
  const newTx: Transaction = {
    id: "tx_" + Math.random().toString(36).substr(2, 9),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    planName,
    amount: parseFloat(amount),
    interval,
    status: "success",
    stripePaymentId: transactionId || "ch_sim_" + Math.random().toString(36).substr(2, 10),
    createdAt: new Date().toISOString()
  };

  db.transactions.unshift(newTx);

  // Create welcome notification
  const logNotif: NotificationLog = {
    id: "notif_" + Math.random().toString(36).substr(2, 9),
    userId: user.id,
    appName: "SaaS Billing Core",
    type: "in_app",
    title: `Nâng cấp thành công gói ${planName}!`,
    message: `Cảm ơn bạn đã đăng ký gói ${planName} của hệ thống. Bạn có hiệu lực sử dụng đầy đủ các tính năng đến ngày ${db.users[userIndex].nextRenewalDate}.`,
    sentAt: new Date().toISOString(),
    billingDate: db.users[userIndex].nextRenewalDate,
    read: false
  };
  db.notifications.unshift(logNotif);

  writeDB(db);

  res.json({
    success: true,
    user: db.users[userIndex],
    transaction: newTx
  });
});

// Admin mock simulation actions to reset DB or populate fresh dummy transactions for testing!
app.post("/api/admin/reset-db", (req, res) => {
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }
  initDatabase();
  res.json({ success: true, message: "Database reinitialized successfully." });
});

// Configure Vite integration for continuous operation
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

setupVite();

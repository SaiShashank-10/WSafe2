import { User, UserRole } from '../types';

// --- Types ---
interface DBUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string; // Stored in localStorage (In a real app, this must be hashed)
  phone?: string;
  avatar: string;
  createdAt: string;
}

// --- LocalStorage "Database" Helpers ---
const DB_KEY = 'aura_safe_users_db';
const SESSION_KEY = 'aura_safe_current_session';

const getDB = (): DBUser[] => {
  try {
    const data = localStorage.getItem(DB_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

const saveDB = (users: DBUser[]) => {
  localStorage.setItem(DB_KEY, JSON.stringify(users));
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- Auth Service Implementation ---
export const authService = {

  // --- Session Management ---
  getSession: (): User | null => {
    try {
      const sessionData = localStorage.getItem(SESSION_KEY);
      if (!sessionData) return null;
      return JSON.parse(sessionData);
    } catch (e) {
      return null;
    }
  },

  setSession: (user: User) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  },

  logout: async () => {
    await delay(300);
    localStorage.removeItem(SESSION_KEY);
  },

  // --- Mobile OTP Auth ---

  // Step 1: Request OTP
  requestOTP: async (phoneNumber: string): Promise<{ success: boolean; message: string }> => {
    await delay(1000); // Simulate network

    // Simple validation
    if (phoneNumber.length < 5) {
      throw new Error("Invalid phone number format.");
    }

    // SIMULATION: Log the OTP to console so the user can see it
    const mockOTP = "123456";
    console.log(`%c[Aura Safe Mock SMS] Your OTP for ${phoneNumber} is: ${mockOTP}`, "color: #10b981; font-weight: bold; font-size: 14px; padding: 4px; border: 1px solid #10b981; border-radius: 4px;");

    return { success: true, message: "OTP sent. (Check console for code: 123456)" };
  },

  // Step 2: Verify OTP
  verifyOTP: async (phoneNumber: string, otp: string, role: UserRole): Promise<User> => {
    await delay(1000);

    // Mock verification
    if (otp !== '123456') {
      throw new Error("Invalid OTP code.");
    }

    // Check if user exists in DB
    const users = getDB();
    let user = users.find(u => u.phone === phoneNumber);

    if (!user) {
      // Create new user via Phone
      user = {
        id: 'user_' + Date.now(),
        name: 'Mobile User',
        email: phoneNumber, // Use phone as identifier if email missing
        phone: phoneNumber,
        role: role,
        avatar: `https://ui-avatars.com/api/?name=Mobile+User&background=random&color=fff&background=6366f1`,
        createdAt: new Date().toISOString()
      };
      users.push(user);
    } else if (user.role !== role) {
      // Update role if login intent is different
      user.role = role;
    }

    saveDB(users);

    const appUser: User = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar
    };

    authService.setSession(appUser);
    return appUser;
  },

  // --- Email Auth ---

  registerEmail: async (name: string, email: string, password: string, role: UserRole): Promise<User> => {
    await delay(1200);
    const users = getDB();

    if (users.find(u => u.email === email)) {
      throw new Error("Email already registered. Please login.");
    }

    const newUser: DBUser = {
      id: 'user_' + Date.now(),
      name,
      email,
      password, // Warning: Storing plain text for demo only
      role,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveDB(users);

    const appUser: User = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      avatar: newUser.avatar
    };

    authService.setSession(appUser);
    return appUser;
  },

  loginEmail: async (email: string, password: string, role: UserRole): Promise<User> => {
    await delay(1000);
    const users = getDB();
    const user = users.find(u => u.email === email);

    if (!user) {
      throw new Error("Account not found. Please sign up.");
    }

    // Check password (if user was created via Google/Phone, they might not have a password)
    if (!user.password) {
      throw new Error("This account uses Social Login. Please sign in with Google or Phone.");
    }

    if (user.password !== password) {
      throw new Error("Incorrect password.");
    }

    // Update role if changed
    if (user.role !== role) {
      user.role = role;
      saveDB(users);
    }

    const appUser: User = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar
    };

    authService.setSession(appUser);
    return appUser;
  },

  // --- Google Auth (Mock) ---
  loginGoogle: async (role: UserRole): Promise<User> => {
    await delay(1500); // Simulate popup delay

    const mockGoogleUser = {
      name: "Alex Doe",
      email: "alex.doe@gmail.com",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"
    };

    // Check existence
    const users = getDB();
    let user = users.find(u => u.email === mockGoogleUser.email);

    if (!user) {
      user = {
        id: 'google_' + Date.now(),
        name: mockGoogleUser.name,
        email: mockGoogleUser.email,
        role: role,
        avatar: mockGoogleUser.avatar,
        createdAt: new Date().toISOString()
      };
      users.push(user);
    } else if (user.role !== role) {
      user.role = role;
    }

    saveDB(users);

    const appUser: User = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar
    };

    authService.setSession(appUser);
    return appUser;
  }
};
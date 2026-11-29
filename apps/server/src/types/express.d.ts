/**
 * Augment Express global namespace so passport's req.user
 * does not conflict with our AuthRequest.user type.
 */
declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      role: string;
    }
  }
}

export {};

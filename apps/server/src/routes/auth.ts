import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { signToken } from '../utils/jwt';
import { AppError } from '../middleware/error-handler';
import { authenticate, AuthRequest } from '../middleware/auth';

export const authRouter = Router();

// ─── Validation schemas ───────────────────────────────────────────────────────

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  // Treat empty string as absent — only store non-empty phone values
  phone: z.string().min(7).max(20).optional().or(z.literal('').transform(() => undefined)),
  password: z.string().min(8),
  role: z.enum(['PLAYER', 'ORGANIZATION', 'TEAM_OWNER', 'AUCTIONEER']).default('PLAYER'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// ─── Passport Google OAuth ────────────────────────────────────────────────────

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL: process.env.GOOGLE_CALLBACK_URL!,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error('No email from Google'));

        let user = await prisma.user.findUnique({ where: { googleId: profile.id } });
        if (!user) {
          user = await prisma.user.upsert({
            where: { email },
            update: { googleId: profile.id, isVerified: true },
            create: {
              name: profile.displayName,
              email,
              googleId: profile.id,
              avatar: profile.photos?.[0]?.value,
              isVerified: true,
              role: 'PLAYER',
            },
          });
        }
        done(null, user);
      } catch (err) {
        done(err as Error);
      }
    },
  ),
);

// ─── Passport Facebook OAuth ──────────────────────────────────────────────────

passport.use(
  new FacebookStrategy(
    {
      clientID: process.env.FACEBOOK_APP_ID!,
      clientSecret: process.env.FACEBOOK_APP_SECRET!,
      callbackURL: process.env.FACEBOOK_CALLBACK_URL!,
      profileFields: ['id', 'emails', 'name', 'photos'],
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error('No email from Facebook'));

        let user = await prisma.user.findUnique({ where: { facebookId: profile.id } });
        if (!user) {
          user = await prisma.user.upsert({
            where: { email },
            update: { facebookId: profile.id, isVerified: true },
            create: {
              name: `${profile.name?.givenName} ${profile.name?.familyName}`.trim(),
              email,
              facebookId: profile.id,
              avatar: profile.photos?.[0]?.value,
              isVerified: true,
              role: 'PLAYER',
            },
          });
        }
        done(null, user);
      } catch (err) {
        done(err as Error);
      }
    },
  ),
);

// ─── Register ─────────────────────────────────────────────────────────────────

authRouter.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = registerSchema.parse(req.body);

    // Check email uniqueness
    const existingEmail = await prisma.user.findUnique({ where: { email: body.email } });
    if (existingEmail) throw new AppError(409, 'Email address is already registered', 'DUPLICATE_EMAIL');

    // Check phone uniqueness only when a phone was actually provided
    if (body.phone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone: body.phone } });
      if (existingPhone) throw new AppError(409, 'Phone number is already in use', 'DUPLICATE_PHONE');
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        // Only set phone when provided — avoids unique-null collision on MySQL
        ...(body.phone ? { phone: body.phone } : {}),
        passwordHash,
        role: body.role as any,
      },
    });

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.status(201).json({
      success: true,
      data: { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } },
    });
  } catch (err) {
    next(err);
  }
});

// ─── Login ────────────────────────────────────────────────────────────────────

authRouter.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.passwordHash) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');

    if (!user.isActive) throw new AppError(403, 'Account is deactivated', 'ACCOUNT_DISABLED');

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.json({
      success: true,
      data: { token, user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar } },
    });
  } catch (err) {
    next(err);
  }
});

// ─── Me ───────────────────────────────────────────────────────────────────────

authRouter.get('/me', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, name: true, email: true, phone: true, role: true, avatar: true, isVerified: true, createdAt: true },
    });
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// ─── Google OAuth Routes ──────────────────────────────────────────────────────

authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

authRouter.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.FRONTEND_URL}/login?error=google` }),
  (req: Request, res: Response) => {
    const user = req.user as any;
    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${token}`);
  },
);

// ─── Facebook OAuth Routes ────────────────────────────────────────────────────

authRouter.get('/facebook', passport.authenticate('facebook', { scope: ['email'], session: false }));

authRouter.get(
  '/facebook/callback',
  passport.authenticate('facebook', { session: false, failureRedirect: `${process.env.FRONTEND_URL}/login?error=facebook` }),
  (req: Request, res: Response) => {
    const user = req.user as any;
    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${token}`);
  },
);

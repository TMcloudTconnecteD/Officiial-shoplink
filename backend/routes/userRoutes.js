import express from "express";
import { changeCurrentUserPassword, createUser, deleteUserById, getAllUsers, getCurrentUserProfile, getUserById, logUser,logoutCurrentUser, updateCurrentUserProfile, updateUserById } from "../controllers/userController.js";
import { authenticate, authorizeAdmin, authorizeSuperAdmin } from "../middlewares/authMiddlewares.js";
import { authRateLimiter, registrationRateLimiter } from "../middlewares/rateLimiters.js";
import { Clerk } from "@clerk/clerk-sdk-node";
const router = express.Router();

router.route("/").post(registrationRateLimiter, createUser)
.get(authenticate, authorizeAdmin, authorizeSuperAdmin, getAllUsers)

router.post("/auth", authRateLimiter, logUser)
router.post('/clerk', authRateLimiter, async (req, res) => {
	try {
		const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
		const username = typeof req.body?.username === "string" ? req.body.username.trim().slice(0, 80) : "";
		const referralCode = typeof req.body?.referralCode === 'string'
			? req.body.referralCode.trim().toUpperCase()
			: '';
		const clerkSessionToken = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
		if (!process.env.CLERK_SECRET_KEY) {
			return res.status(503).json({ message: 'Clerk sign-in is temporarily unavailable.' });
		}
		if (!clerkSessionToken) return res.status(401).json({ message: 'A valid Clerk session is required.' });

		let clerkUser;
		try {
			const clerk = new Clerk({ secretKey: process.env.CLERK_SECRET_KEY });
			const verifiedSession = await clerk.sessions.verifySessionToken(clerkSessionToken);
			if (!verifiedSession?.sub) {
				return res.status(401).json({ message: 'The Clerk session could not be verified.' });
			}
			clerkUser = await clerk.users.getUser(verifiedSession.sub);
		} catch (verificationError) {
			console.error('Clerk identity verification failed.');
			return res.status(verificationError?.status === 401 || verificationError?.status === 403 ? 401 : 503)
				.json({ message: 'Clerk sign-in could not verify your account. Please try again.' });
		}

		const primaryEmail = clerkUser.emailAddresses?.find(
			(address) => address.id === clerkUser.primaryEmailAddressId
		);
		const verifiedEmail = primaryEmail?.verification?.status === 'verified'
			? primaryEmail.emailAddress.trim().toLowerCase()
			: '';
		if (!verifiedEmail || !email || email !== verifiedEmail) {
			return res.status(403).json({ message: 'The verified Clerk email does not match this account.' });
		}

		const User = (await import('../models/userModel.js')).default;
		const Referral = (await import('../models/referralModel.js')).default;
		const createToken = (await import('../utils/createToken.js')).default;

		let user = await User.findOne({ email: verifiedEmail });
		if (!user) {
			const referrer = referralCode ? await User.findOne({ referralCode }).select('_id') : null;
			if (referralCode && !referrer) return res.status(400).json({ message: 'That referral code is not valid.' });
			const bcrypt = await import('bcryptjs');
			const salt = await bcrypt.genSalt(10);
			const hashedPassword = await bcrypt.hash(Math.random().toString(36).slice(-8), salt);
			user = new User({
				username: username || verifiedEmail.split('@')[0],
				email: verifiedEmail,
				password: hashedPassword,
			});
			await user.save();
			if (referrer && referrer._id.toString() !== user._id.toString()) {
				try {
					await Referral.create({ referrer: referrer._id, referredUser: user._id, code: referralCode });
				} catch (error) {
					await User.deleteOne({ _id: user._id });
					throw error;
				}
			}
		}
		if (!user.referralCode) {
			user.referralCode = (await import('crypto')).randomBytes(5).toString('hex').toUpperCase();
			await user.save();
		}

		const token = createToken(res, user._id);
		return res.status(200).json({
			_id: user._id,
			username: user.username,
			email: user.email,
			isAdmin: user.isAdmin,
			isSuperAdmin: user.isSuperAdmin,
			referralCode: user.referralCode,
			pointsBalance: user.pointsBalance,
			token,
		});
	} catch (err) {
		console.error('Clerk account synchronization failed:', err);
		return res.status(500).json({ message: 'Clerk sync failed' });
	}
});
router.post('/logout', logoutCurrentUser)


router.route('/profile')
.get(authenticate, getCurrentUserProfile)
.put( authenticate, updateCurrentUserProfile)
router.put('/profile/password', authenticate, changeCurrentUserPassword)


//admin routes!!👇
router.route('/:id')
.delete(authenticate, authorizeAdmin, authorizeSuperAdmin,deleteUserById)
.get(authenticate, authorizeAdmin,authorizeSuperAdmin, getUserById)
.put(authenticate, authorizeAdmin, authorizeSuperAdmin,updateUserById)

export default router;

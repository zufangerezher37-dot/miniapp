const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Payment = require('../models/Payment');
const { validatePhoneNumber } = require('../utils/validation');
const router = express.Router();

// User registration
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, phoneNumber, password, telegramId } = req.body;

    // Validate phone number format
    if (!validatePhoneNumber(phoneNumber)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid phone number format. Must start with +251' 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [{ phoneNumber }, { telegramId }] 
    });
    
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User already exists with this phone number or Telegram ID' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user (initially inactive)
    const user = new User({
      telegramId,
      firstName,
      lastName,
      phoneNumber,
      password: hashedPassword,
      isActive: false // Will be activated after payment verification
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please complete payment verification.',
      userId: user._id
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error during registration' 
    });
  }
});

// User login
router.post('/login', async (req, res) => {
  try {
    const { phoneNumber, password, telegramId } = req.body;

    // Find user by phone number or Telegram ID
    const user = await User.findOne({
      $or: [{ phoneNumber }, { telegramId }]
    });

    if (!user) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(400).json({ 
        success: false, 
        message: 'Account not activated. Please complete payment verification.' 
      });
    }

    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(400).json({ 
        success: false, 
        message: 'Account has been blocked. Please contact support.' 
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, telegramId: user.telegramId },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        vipTier: user.vipTier,
        level: user.level,
        balanceETB: user.balanceETB,
        balanceCoin: user.balanceCoin,
        invitedCount: user.invitedCount
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error during login' 
    });
  }
});

// Forgot password - request verification code
router.post('/forgot-password', async (req, res) => {
  try {
    const { phoneNumber, telegramId } = req.body;

    // Find user and verify Telegram ID matches
    const user = await User.findOne({ phoneNumber });
    if (!user || user.telegramId !== telegramId) {
      return res.status(400).json({ 
        success: false, 
        message: 'No account found with provided details' 
      });
    }

    // Generate verification code (in real app, send via Telegram bot)
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store verification code temporarily (use Redis in production)
    // For demo, we'll just return it
    res.json({
      success: true,
      message: 'Verification code generated',
      verificationCode, // In production, send via Telegram bot
      userInfo: {
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        telegramId: user.telegramId
      }
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

module.exports = router;
const express = require('express');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Transaction = require('../models/Transaction');
const { distributeCommission } = require('../utils/commissionCalculator');
const router = express.Router();

// VIP Tier configuration
const VIP_TIERS = {
  1: { amount: 1000, label: 'VIP 1' },
  2: { amount: 2000, label: 'VIP 2' },
  3: { amount: 5000, label: 'VIP 3' },
  4: { amount: 10000, label: 'VIP 4' },
  5: { amount: 20000, label: 'VIP 5' },
  6: { amount: 50000, label: 'VIP 6' },
  7: { amount: 100000, label: 'VIP 7' },
  8: { amount: 500000, label: 'VIP 8' },
  9: { amount: 1000000, label: 'VIP 9' },
  10: { amount: 2000000, label: 'VIP 10' },
  11: { amount: 5000000, label: 'VIP 11' },
  12: { amount: 10000000, label: 'VIP 12' }
};

// Submit payment verification
router.post('/verify', async (req, res) => {
  try {
    const { 
      userId, 
      vipTier, 
      bankName, 
      transferredByName, 
      bankNumber, 
      transactionId, 
      paymentDate,
      invitedBy 
    } = req.body;

    // Validate VIP tier
    if (!VIP_TIERS[vipTier]) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid VIP tier selected' 
      });
    }

    const paymentAmount = VIP_TIERS[vipTier].amount;

    // Create payment record
    const payment = new Payment({
      userId,
      amount: paymentAmount,
      vipTier,
      bankName,
      transferredByName,
      bankNumber,
      transactionId,
      paymentDate: new Date(paymentDate),
      status: 'pending'
    });

    await payment.save();

    // Update user VIP tier (will be activated after admin verification)
    await User.findByIdAndUpdate(userId, { 
      vipTier,
      invitedBy: invitedBy || null
    });

    res.json({
      success: true,
      message: 'Payment verification submitted. Waiting for admin approval.',
      paymentId: payment._id
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error during payment verification' 
    });
  }
});

// Admin payment verification
router.post('/admin/verify', async (req, res) => {
  try {
    const { paymentId, action, adminId, rejectionReason } = req.body;
    
    const payment = await Payment.findById(paymentId).populate('userId');
    if (!payment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Payment record not found' 
      });
    }

    if (action === 'approve') {
      // Activate user
      payment.userId.isActive = true;
      payment.userId.vipTier = payment.vipTier;
      await payment.userId.save();

      // Update payment status
      payment.status = 'verified';
      payment.verifiedBy = adminId;
      payment.verifiedAt = new Date();
      await payment.save();

      // Create transaction record
      const transaction = new Transaction({
        userId: payment.userId._id,
        type: 'registration',
        amount: payment.amount,
        description: `VIP ${payment.vipTier} Registration`,
        status: 'completed'
      });
      await transaction.save();

      // Distribute commissions if referred
      if (payment.userId.invitedBy) {
        await distributeCommission(payment.userId.invitedBy, payment.amount, payment.userId._id);
      }

      res.json({
        success: true,
        message: 'Payment verified and user activated successfully'
      });

    } else if (action === 'reject') {
      payment.status = 'rejected';
      payment.rejectionReason = rejectionReason;
      await payment.save();

      res.json({
        success: true,
        message: 'Payment rejected successfully'
      });
    }

  } catch (error) {
    console.error('Admin payment verification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error during admin verification' 
    });
  }
});

module.exports = router;
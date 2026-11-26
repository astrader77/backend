import express from 'express';
import {
  verifyInvestmentPassword,
  updateInvestmentPassword,
  getInvestmentSummary,
  updateCashInHand,
  getBankAccounts,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
  getCustomInvestments,
  createCustomInvestment,
  updateCustomInvestment,
  deleteCustomInvestment,
} from '../controllers/investmentController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Password verification and change
router.post('/verify-password', protect, verifyInvestmentPassword);
router.put('/update-password', protect, adminOnly, updateInvestmentPassword);

// Financial & Investment Summary
router.get('/summary', protect, getInvestmentSummary);
router.put('/cash-in-hand', protect, adminOnly, updateCashInHand);

// Bank Accounts CRUD
router.get('/banks', protect, getBankAccounts);
router.post('/banks', protect, adminOnly, createBankAccount);
router.put('/banks/:id', protect, adminOnly, updateBankAccount);
router.delete('/banks/:id', protect, adminOnly, deleteBankAccount);

// Custom Investments CRUD
router.get('/custom', protect, getCustomInvestments);
router.post('/custom', protect, adminOnly, createCustomInvestment);
router.put('/custom/:id', protect, adminOnly, updateCustomInvestment);
router.delete('/custom/:id', protect, adminOnly, deleteCustomInvestment);

export default router;

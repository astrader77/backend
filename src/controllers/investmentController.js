import Product from '../models/Product.js';
import Setting from '../models/Setting.js';
import BankAccount from '../models/BankAccount.js';
import Investment from '../models/Investment.js';
import AuditLog from '../models/AuditLog.js';

// @desc    Verify Investment Page Password
// @route   POST /api/investments/verify-password
export const verifyInvestmentPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: 'Password is required' });
    }

    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({});
    }

    const correctPassword = settings.investmentPassword || '1234';

    if (password.trim() === correctPassword.trim()) {
      return res.json({ success: true, verified: true, message: 'Access Granted' });
    } else {
      return res.status(401).json({ success: false, message: 'Incorrect password! Please try again.' });
    }
  } catch (error) {
    console.error('[verifyInvestmentPassword Error]:', error);
    return res.status(500).json({ success: false, message: 'Password verification failed' });
  }
};

// @desc    Update Investment Page Password
// @route   PUT /api/investments/update-password
export const updateInvestmentPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.trim().length < 4) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 4 characters long',
      });
    }

    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({});
    }

    const currentSaved = settings.investmentPassword || '1234';
    if (currentPassword && currentPassword.trim() !== currentSaved.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    settings.investmentPassword = newPassword.trim();
    await settings.save();

    await AuditLog.create({
      action: 'INVESTMENT_PASSWORD_CHANGED',
      entityType: 'Setting',
      entityId: settings._id,
      details: { updated: true },
      performedBy: req.user ? req.user._id : null,
      performedByName: req.user ? req.user.name : 'Admin',
    });

    return res.json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    console.error('[updateInvestmentPassword Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to update password' });
  }
};

// @desc    Get complete Investment & Financial Summary
// @route   GET /api/investments/summary
export const getInvestmentSummary = async (req, res) => {
  try {
    const [products, bankAccounts, customInvestments, settings] = await Promise.all([
      Product.find({ isActive: true }).sort({ productName: 1 }),
      BankAccount.find({ isActive: true }).sort({ bankName: 1 }),
      Investment.find().sort({ createdAt: -1 }),
      Setting.findOne(),
    ]);

    // 1. Shop Stock Investment Calculation
    const productBreakdown = products.map((p) => {
      const stock = p.currentStock || 0;
      const buyPrice = p.purchasePrice || 0;
      const sellPrice = p.sellingPrice || 0;
      const totalCost = Math.round(stock * buyPrice * 100) / 100;
      const totalSaleValue = Math.round(stock * sellPrice * 100) / 100;
      const expectedProfit = Math.round((totalSaleValue - totalCost) * 100) / 100;

      return {
        _id: p._id,
        productName: p.productName,
        category: p.category,
        currentStock: stock,
        unit: p.unit,
        kgPerBag: p.kgPerBag,
        purchasePrice: buyPrice,
        sellingPrice: sellPrice,
        totalCost,
        totalSaleValue,
        expectedProfit,
      };
    });

    const shopStockValue = productBreakdown.reduce((sum, item) => sum + item.totalCost, 0);
    const shopExpectedSalesValue = productBreakdown.reduce((sum, item) => sum + item.totalSaleValue, 0);
    const shopExpectedProfit = shopExpectedSalesValue - shopStockValue;
    const totalStockBags = productBreakdown.reduce((sum, item) => sum + item.currentStock, 0);

    // 2. Bank Accounts Calculation
    const totalBankBalance = bankAccounts.reduce((sum, acc) => sum + (Number(acc.balance) || 0), 0);

    // 3. Cash in Hand
    const cashInHand = settings?.cashInHand || 0;

    // 4. Other Custom Investments (Market Receivables, Godown, Vehicles, etc.)
    const totalOtherInvestments = customInvestments.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

    // Grouping by category
    const categoryTotals = {};
    customInvestments.forEach((inv) => {
      const cat = inv.category || 'Other Business Capital';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + (Number(inv.amount) || 0);
    });

    // 5. Total Net Worth / Grand Total Investment
    const grandTotalInvestment = shopStockValue + totalBankBalance + cashInHand + totalOtherInvestments;

    // 6. Distribution Breakdown for Charts
    const distribution = [
      {
        name: 'Shop Inventory Stock',
        amount: shopStockValue,
        percentage: grandTotalInvestment > 0 ? Math.round((shopStockValue / grandTotalInvestment) * 100) : 0,
        color: '#10b981', // emerald
      },
      {
        name: 'Bank Accounts',
        amount: totalBankBalance,
        percentage: grandTotalInvestment > 0 ? Math.round((totalBankBalance / grandTotalInvestment) * 100) : 0,
        color: '#3b82f6', // blue
      },
      {
        name: 'Cash in Hand',
        amount: cashInHand,
        percentage: grandTotalInvestment > 0 ? Math.round((cashInHand / grandTotalInvestment) * 100) : 0,
        color: '#f59e0b', // amber
      },
    ];

    Object.entries(categoryTotals).forEach(([cat, amount]) => {
      distribution.push({
        name: cat,
        amount,
        percentage: grandTotalInvestment > 0 ? Math.round((amount / grandTotalInvestment) * 100) : 0,
        color: '#8b5cf6', // purple
      });
    });

    return res.json({
      success: true,
      data: {
        totals: {
          grandTotalInvestment,
          shopStockValue,
          shopExpectedSalesValue,
          shopExpectedProfit,
          totalStockBags,
          totalProductsCount: products.length,
          totalBankBalance,
          bankAccountsCount: bankAccounts.length,
          cashInHand,
          totalOtherInvestments,
        },
        distribution,
        categoryTotals,
        productBreakdown,
        bankAccounts,
        customInvestments,
      },
    });
  } catch (error) {
    console.error('[getInvestmentSummary Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch investment summary' });
  }
};

// @desc    Update Cash in Hand
// @route   PUT /api/investments/cash-in-hand
export const updateCashInHand = async (req, res) => {
  try {
    const { cashInHand } = req.body;
    const amount = Math.max(0, Number(cashInHand) || 0);

    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({ cashInHand: amount });
    } else {
      settings.cashInHand = amount;
      await settings.save();
    }

    return res.json({
      success: true,
      message: 'Cash in hand updated successfully',
      cashInHand: settings.cashInHand,
    });
  } catch (error) {
    console.error('[updateCashInHand Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to update cash in hand' });
  }
};

// ==========================================
// BANK ACCOUNT CRUD CONTROLLERS
// ==========================================

export const getBankAccounts = async (req, res) => {
  try {
    const accounts = await BankAccount.find({ isActive: true }).sort({ bankName: 1 });
    return res.json({ success: true, data: accounts });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch bank accounts' });
  }
};

export const createBankAccount = async (req, res) => {
  try {
    const { bankName, accountTitle, accountNumber, branch, balance, notes } = req.body;

    if (!bankName || !accountTitle) {
      return res.status(400).json({
        success: false,
        message: 'Bank name and account title are required',
      });
    }

    const account = await BankAccount.create({
      bankName: bankName.trim(),
      accountTitle: accountTitle.trim(),
      accountNumber: accountNumber?.trim() || '',
      branch: branch?.trim() || '',
      balance: Number(balance) || 0,
      notes: notes?.trim() || '',
    });

    return res.status(201).json({
      success: true,
      message: 'Bank account added successfully',
      data: account,
    });
  } catch (error) {
    console.error('[createBankAccount Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to create bank account' });
  }
};

export const updateBankAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { bankName, accountTitle, accountNumber, branch, balance, notes } = req.body;

    const account = await BankAccount.findById(id);
    if (!account) {
      return res.status(404).json({ success: false, message: 'Bank account not found' });
    }

    if (bankName !== undefined) account.bankName = bankName.trim();
    if (accountTitle !== undefined) account.accountTitle = accountTitle.trim();
    if (accountNumber !== undefined) account.accountNumber = accountNumber.trim();
    if (branch !== undefined) account.branch = branch.trim();
    if (balance !== undefined) account.balance = Number(balance) || 0;
    if (notes !== undefined) account.notes = notes.trim();

    await account.save();

    return res.json({
      success: true,
      message: 'Bank account updated successfully',
      data: account,
    });
  } catch (error) {
    console.error('[updateBankAccount Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to update bank account' });
  }
};

export const deleteBankAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const account = await BankAccount.findById(id);
    if (!account) {
      return res.status(404).json({ success: false, message: 'Bank account not found' });
    }

    account.isActive = false;
    await account.save();

    return res.json({
      success: true,
      message: 'Bank account removed successfully',
    });
  } catch (error) {
    console.error('[deleteBankAccount Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete bank account' });
  }
};

// ==========================================
// CUSTOM INVESTMENTS / ASSETS CRUD
// ==========================================

export const getCustomInvestments = async (req, res) => {
  try {
    const investments = await Investment.find().sort({ createdAt: -1 });
    return res.json({ success: true, data: investments });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch investments' });
  }
};

export const createCustomInvestment = async (req, res) => {
  try {
    const { title, category, amount, location, notes, date } = req.body;

    if (!title || amount === undefined || Number(amount) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Title and valid amount are required',
      });
    }

    const investment = await Investment.create({
      title: title.trim(),
      category: category || 'Other Business Capital',
      amount: Number(amount) || 0,
      location: location?.trim() || '',
      notes: notes?.trim() || '',
      date: date ? new Date(date) : new Date(),
    });

    return res.status(201).json({
      success: true,
      message: 'Investment record created successfully',
      data: investment,
    });
  } catch (error) {
    console.error('[createCustomInvestment Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to create investment record' });
  }
};

export const updateCustomInvestment = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, category, amount, location, notes, date } = req.body;

    const investment = await Investment.findById(id);
    if (!investment) {
      return res.status(404).json({ success: false, message: 'Investment record not found' });
    }

    if (title !== undefined) investment.title = title.trim();
    if (category !== undefined) investment.category = category;
    if (amount !== undefined) investment.amount = Number(amount) || 0;
    if (location !== undefined) investment.location = location.trim();
    if (notes !== undefined) investment.notes = notes.trim();
    if (date !== undefined) investment.date = new Date(date);

    await investment.save();

    return res.json({
      success: true,
      message: 'Investment record updated successfully',
      data: investment,
    });
  } catch (error) {
    console.error('[updateCustomInvestment Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to update investment record' });
  }
};

export const deleteCustomInvestment = async (req, res) => {
  try {
    const { id } = req.params;
    await Investment.findByIdAndDelete(id);

    return res.json({
      success: true,
      message: 'Investment record deleted successfully',
    });
  } catch (error) {
    console.error('[deleteCustomInvestment Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete investment record' });
  }
};

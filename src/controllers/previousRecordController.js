import PreviousRecord from '../models/PreviousRecord.js';

// @desc    Get all previous records with filtering & summary
// @route   GET /api/previous-records
export const getPreviousRecords = async (req, res) => {
  try {
    const { type, search, startDate, endDate, paymentStatus } = req.query;

    const query = {};

    if (type && type !== 'ALL') {
      query.recordType = type;
    }

    if (paymentStatus && paymentStatus !== 'ALL') {
      query.paymentStatus = paymentStatus;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { partyName: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
      ];
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const records = await PreviousRecord.find(query).sort({ date: -1, createdAt: -1 });

    // Calculate isolated summaries for this page only
    const allRecords = await PreviousRecord.find();
    const totalSales = allRecords
      .filter((r) => r.recordType === 'SALE')
      .reduce((sum, r) => sum + (r.totalAmount || 0), 0);

    const directPurchases = allRecords
      .filter((r) => r.recordType === 'PURCHASE')
      .reduce((sum, r) => sum + (r.totalAmount || 0), 0);

    const saleCostPurchases = allRecords
      .filter((r) => r.recordType === 'SALE' && r.costPrice > 0)
      .reduce((sum, r) => {
        const qty = r.quantity > 0 ? r.quantity : 1;
        return sum + r.costPrice * qty;
      }, 0);

    const totalPurchases = directPurchases + saleCostPurchases;

    const totalExpenses = allRecords
      .filter((r) => r.recordType === 'EXPENSE')
      .reduce((sum, r) => sum + (r.totalAmount || 0), 0);

    const totalProfit = allRecords
      .filter((r) => r.recordType === 'SALE')
      .reduce((sum, r) => sum + (r.profit || 0), 0);

    const totalRecordsCount = allRecords.length;

    return res.json({
      success: true,
      data: records,
      summary: {
        totalRecordsCount,
        totalSales,
        totalPurchases,
        totalExpenses,
        totalProfit,
      },
    });
  } catch (error) {
    console.error('[getPreviousRecords Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch previous records' });
  }
};

// @desc    Create a previous record
// @route   POST /api/previous-records
export const createPreviousRecord = async (req, res) => {
  try {
    const {
      recordType,
      title,
      category,
      date,
      quantity,
      unit,
      costPrice,
      salePrice,
      rate,
      totalAmount,
      profit,
      partyName,
      partyContact,
      paymentStatus,
      paymentMethod,
      notes,
    } = req.body;

    if (!title || totalAmount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Title and Total Amount are required',
      });
    }

    const record = await PreviousRecord.create({
      recordType: recordType || 'SALE',
      title: title.trim(),
      category: category?.trim() || 'General',
      date: date ? new Date(date) : new Date(),
      quantity: Number(quantity) || 0,
      unit: unit?.trim() || 'Bag',
      costPrice: Number(costPrice) || 0,
      salePrice: Number(salePrice) || 0,
      rate: Number(rate) || 0,
      totalAmount: Number(totalAmount) || 0,
      profit: Number(profit) || 0,
      partyName: partyName?.trim() || '',
      partyContact: partyContact?.trim() || '',
      paymentStatus: paymentStatus || 'PAID',
      paymentMethod: paymentMethod || 'Cash',
      notes: notes?.trim() || '',
      createdBy: req.user ? req.user._id : null,
    });

    return res.status(201).json({
      success: true,
      message: 'Previous record saved successfully',
      data: record,
    });
  } catch (error) {
    console.error('[createPreviousRecord Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to save previous record' });
  }
};

// @desc    Update a previous record
// @route   PUT /api/previous-records/:id
export const updatePreviousRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await PreviousRecord.findById(id);

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    const {
      recordType,
      title,
      category,
      date,
      quantity,
      unit,
      costPrice,
      salePrice,
      rate,
      totalAmount,
      profit,
      partyName,
      partyContact,
      paymentStatus,
      paymentMethod,
      notes,
    } = req.body;

    if (recordType !== undefined) record.recordType = recordType;
    if (title !== undefined) record.title = title.trim();
    if (category !== undefined) record.category = category.trim();
    if (date !== undefined) record.date = new Date(date);
    if (quantity !== undefined) record.quantity = Number(quantity) || 0;
    if (unit !== undefined) record.unit = unit.trim();
    if (costPrice !== undefined) record.costPrice = Number(costPrice) || 0;
    if (salePrice !== undefined) record.salePrice = Number(salePrice) || 0;
    if (rate !== undefined) record.rate = Number(rate) || 0;
    if (totalAmount !== undefined) record.totalAmount = Number(totalAmount) || 0;
    if (profit !== undefined) record.profit = Number(profit) || 0;
    if (partyName !== undefined) record.partyName = partyName.trim();
    if (partyContact !== undefined) record.partyContact = partyContact.trim();
    if (paymentStatus !== undefined) record.paymentStatus = paymentStatus;
    if (paymentMethod !== undefined) record.paymentMethod = paymentMethod;
    if (notes !== undefined) record.notes = notes.trim();

    await record.save();

    return res.json({
      success: true,
      message: 'Previous record updated successfully',
      data: record,
    });
  } catch (error) {
    console.error('[updatePreviousRecord Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to update record' });
  }
};

// @desc    Delete a previous record
// @route   DELETE /api/previous-records/:id
export const deletePreviousRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await PreviousRecord.findByIdAndDelete(id);

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    return res.json({
      success: true,
      message: 'Previous record deleted successfully',
    });
  } catch (error) {
    console.error('[deletePreviousRecord Error]:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete record' });
  }
};

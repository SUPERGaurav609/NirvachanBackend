import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { protect, adminOnly } from '../middleware/auth.js';
import District from '../models/District.js';
import Block from '../models/Block.js';
import GramPanchayat from '../models/GramPanchayat.js';
import Panchayat from '../models/Panchayat.js';
import PollingCenter from '../models/PollingCenter.js';
import PollingBooth from '../models/PollingBooth.js';
import Ward from '../models/Ward.js';
import Village from '../models/Village.js';
import User from '../models/User.js';
import NirvachanData from '../models/NirvachanData.js';
import BulkUpload from '../models/BulkUpload.js';

const router = express.Router();

// Multer setup for PDF uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.resolve('uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname.replace(/\s+/g, '_')}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      file.mimetype === 'application/pdf' ||
      ext === '.xlsx' ||
      ext === '.xls' ||
      ext === '.csv'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, Excel (.xlsx, .xls), or CSV files are allowed'), false);
    }
  },
  limits: { fileSize: 20 * 1024 * 1024 },
});

router.use(protect, adminOnly);

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const [
      totalDistricts,
      totalPanchayats,
      totalVillages,
      totalEmployees,
      totalRecords,
      newAddCount,
      marriedRemoveCount,
      dieRemoveCount,
      pendingCount,
      approvedCount,
      recentRecords,
    ] = await Promise.all([
      District.countDocuments(),
      Panchayat.countDocuments(),
      Village.countDocuments(),
      User.countDocuments({ role: 'panchayat' }),
      NirvachanData.countDocuments(),
      NirvachanData.countDocuments({ actionType: 'NEW_ADD' }),
      NirvachanData.countDocuments({ actionType: 'MARRIED_REMOVE' }),
      NirvachanData.countDocuments({ actionType: 'DIE_REMOVE' }),
      NirvachanData.countDocuments({ status: 'PENDING' }),
      NirvachanData.countDocuments({ status: 'APPROVED' }),
      NirvachanData.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('district', 'name')
        .populate('panchayat', 'name')
        .populate('village', 'name')
        .populate('addedBy', 'name email employeeCode'),
    ]);

    res.json({
      stats: {
        totalDistricts,
        totalPanchayats,
        totalVillages,
        totalEmployees,
        totalRecords,
        newAddCount,
        marriedRemoveCount,
        dieRemoveCount,
        pendingCount,
        approvedCount,
      },
      recentRecords,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= DISTRICTS =================
router.get('/districts', async (req, res) => {
  try {
    const districts = await District.find().sort({ name: 1 });
    res.json(districts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/districts', async (req, res) => {
  try {
    const { name, code, state } = req.body;
    if (!name) return res.status(400).json({ message: 'District name is required' });
    const district = await District.create({ name, code, state, createdBy: req.user._id });
    res.status(201).json(district);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'District already exists' : error.message });
  }
});

router.put('/districts/:id', async (req, res) => {
  try {
    const { name, code, state } = req.body;
    const district = await District.findByIdAndUpdate(
      req.params.id,
      { name, code, state },
      { new: true, runValidators: true }
    );
    if (!district) return res.status(404).json({ message: 'District not found' });
    res.json(district);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/districts/:id', async (req, res) => {
  try {
    const district = await District.findByIdAndDelete(req.params.id);
    if (!district) return res.status(404).json({ message: 'District not found' });
    res.json({ message: 'District deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= BLOCKS (VIKAS KHAND) =================
router.get('/blocks', async (req, res) => {
  try {
    const filter = {};
    if (req.query.district) filter.district = req.query.district;
    if (req.query.panchayat) filter.panchayat = req.query.panchayat;
    const blocks = await Block.find(filter)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .sort({ name: 1 });
    res.json(blocks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/blocks', async (req, res) => {
  try {
    const { name, code, district, panchayat } = req.body;
    if (!name || !district) return res.status(400).json({ message: 'Block name and district are required' });
    const created = await Block.create({ name, code, district, panchayat: panchayat || null, createdBy: req.user._id });
    const populated = await Block.findById(created._id)
      .populate('district', 'name code')
      .populate('panchayat', 'name code');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Block already exists in this district' : error.message });
  }
});

router.put('/blocks/:id', async (req, res) => {
  try {
    const { name, code, district, panchayat } = req.body;
    const updated = await Block.findByIdAndUpdate(
      req.params.id,
      { name, code, district, panchayat: panchayat || null },
      { new: true, runValidators: true }
    )
      .populate('district', 'name code')
      .populate('panchayat', 'name code');
    if (!updated) return res.status(404).json({ message: 'Block not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/blocks/:id', async (req, res) => {
  try {
    const deleted = await Block.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Block not found' });
    res.json({ message: 'Block deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= GRAM PANCHAYATS =================
router.get('/gram-panchayats', async (req, res) => {
  try {
    const filter = {};
    if (req.query.block) filter.block = req.query.block;
    if (req.query.panchayat) filter.panchayat = req.query.panchayat;
    const gps = await GramPanchayat.find(filter)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('block', 'name code')
      .sort({ name: 1 });
    res.json(gps);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/gram-panchayats', async (req, res) => {
  try {
    const { name, code, district, panchayat, block } = req.body;
    if (!name || !district || !block) {
      return res.status(400).json({ message: 'Name, district, and block are required' });
    }
    const created = await GramPanchayat.create({
      name,
      code,
      district,
      panchayat: panchayat || null,
      block,
      createdBy: req.user._id,
    });
    const populated = await GramPanchayat.findById(created._id)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('block', 'name code');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Gram Panchayat already exists in this block' : error.message });
  }
});

router.put('/gram-panchayats/:id', async (req, res) => {
  try {
    const { name, code, district, panchayat, block } = req.body;
    const updated = await GramPanchayat.findByIdAndUpdate(
      req.params.id,
      { name, code, district, panchayat: panchayat || null, block },
      { new: true, runValidators: true }
    )
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('block', 'name code');
    if (!updated) return res.status(404).json({ message: 'Gram Panchayat not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/gram-panchayats/:id', async (req, res) => {
  try {
    const deleted = await GramPanchayat.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Gram Panchayat not found' });
    res.json({ message: 'Gram Panchayat deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= POLLING CENTERS (MATDAN KENDRA) =================
router.get('/polling-centers', async (req, res) => {
  try {
    const filter = {};
    if (req.query.district) filter.district = req.query.district;
    if (req.query.panchayat) filter.panchayat = req.query.panchayat;
    const centers = await PollingCenter.find(filter)
      .populate('district', 'name code')
      .populate('block', 'name code')
      .populate('panchayat', 'name code')
      .sort({ name: 1 });
    res.json(centers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/polling-centers', async (req, res) => {
  try {
    const { name, code, district, block, panchayat } = req.body;
    if (!name || !district || !panchayat) {
      return res.status(400).json({ message: 'Name, district, and panchayat are required' });
    }
    const created = await PollingCenter.create({
      name,
      code,
      district,
      block: block || null,
      panchayat,
      createdBy: req.user._id,
    });
    const populated = await PollingCenter.findById(created._id)
      .populate('district', 'name code')
      .populate('block', 'name code')
      .populate('panchayat', 'name code');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Polling Center already exists' : error.message });
  }
});

router.put('/polling-centers/:id', async (req, res) => {
  try {
    const { name, code, district, block, panchayat } = req.body;
    const updated = await PollingCenter.findByIdAndUpdate(
      req.params.id,
      { name, code, district, block: block || null, panchayat },
      { new: true, runValidators: true }
    )
      .populate('district', 'name code')
      .populate('block', 'name code')
      .populate('panchayat', 'name code');
    if (!updated) return res.status(404).json({ message: 'Polling Center not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/polling-centers/:id', async (req, res) => {
  try {
    const deleted = await PollingCenter.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Polling Center not found' });
    res.json({ message: 'Polling Center deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= POLLING BOOTHS (MATDAN STHAL) =================
router.get('/polling-booths', async (req, res) => {
  try {
    const filter = {};
    if (req.query.pollingCenter) filter.pollingCenter = req.query.pollingCenter;
    const booths = await PollingBooth.find(filter)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('pollingCenter', 'name code')
      .sort({ name: 1 });
    res.json(booths);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/polling-booths', async (req, res) => {
  try {
    const { name, code, district, panchayat, pollingCenter } = req.body;
    if (!name || !district || !panchayat || !pollingCenter) {
      return res.status(400).json({ message: 'Name, district, panchayat, and polling center are required' });
    }
    const created = await PollingBooth.create({
      name,
      code,
      district,
      panchayat,
      pollingCenter,
      createdBy: req.user._id,
    });
    const populated = await PollingBooth.findById(created._id)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('pollingCenter', 'name code');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Polling Booth already exists' : error.message });
  }
});

router.put('/polling-booths/:id', async (req, res) => {
  try {
    const { name, code, district, panchayat, pollingCenter } = req.body;
    const updated = await PollingBooth.findByIdAndUpdate(
      req.params.id,
      { name, code, district, panchayat, pollingCenter },
      { new: true, runValidators: true }
    )
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('pollingCenter', 'name code');
    if (!updated) return res.status(404).json({ message: 'Polling Booth not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/polling-booths/:id', async (req, res) => {
  try {
    const deleted = await PollingBooth.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Polling Booth not found' });
    res.json({ message: 'Polling Booth deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= WARDS =================
router.get('/wards', async (req, res) => {
  try {
    const filter = {};
    if (req.query.panchayat) filter.panchayat = req.query.panchayat;
    const wards = await Ward.find(filter)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('pollingCenter', 'name code')
      .sort({ wardNumber: 1 });
    res.json(wards);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/wards', async (req, res) => {
  try {
    const { wardNumber, attachedWard, district, panchayat, pollingCenter } = req.body;
    if (!wardNumber || !district || !panchayat) {
      return res.status(400).json({ message: 'Ward number, district, and panchayat are required' });
    }
    const created = await Ward.create({
      wardNumber,
      attachedWard,
      district,
      panchayat,
      pollingCenter: pollingCenter || null,
      createdBy: req.user._id,
    });
    const populated = await Ward.findById(created._id)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('pollingCenter', 'name code');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Ward already exists in this panchayat' : error.message });
  }
});

router.put('/wards/:id', async (req, res) => {
  try {
    const { wardNumber, attachedWard, district, panchayat, pollingCenter } = req.body;
    const updated = await Ward.findByIdAndUpdate(
      req.params.id,
      { wardNumber, attachedWard, district, panchayat, pollingCenter: pollingCenter || null },
      { new: true, runValidators: true }
    )
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('pollingCenter', 'name code');
    if (!updated) return res.status(404).json({ message: 'Ward not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/wards/:id', async (req, res) => {
  try {
    const deleted = await Ward.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Ward not found' });
    res.json({ message: 'Ward deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= PANCHAYATS =================
router.get('/panchayats', async (req, res) => {
  try {
    const filter = {};
    if (req.query.district) filter.district = req.query.district;
    const panchayats = await Panchayat.find(filter)
      .populate('district', 'name code')
      .sort({ name: 1 });
    res.json(panchayats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/panchayats', async (req, res) => {
  try {
    const { name, code, district, signature } = req.body;
    if (!name || !district) {
      return res.status(400).json({ message: 'Panchayat name and district are required' });
    }
    const created = await Panchayat.create({ name, code, district, signature: signature || '', createdBy: req.user._id });
    const populated = await created.populate('district', 'name code');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Panchayat already exists in this district' : error.message });
  }
});

router.put('/panchayats/:id', async (req, res) => {
  try {
    const { name, code, district, signature } = req.body;
    const updateData = { name, code, district };
    if (signature !== undefined) updateData.signature = signature;
    const updated = await Panchayat.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('district', 'name code');
    if (!updated) return res.status(404).json({ message: 'Panchayat not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/panchayats/:id', async (req, res) => {
  try {
    const deleted = await Panchayat.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Panchayat not found' });
    res.json({ message: 'Panchayat deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= VILLAGES =================
router.get('/villages', async (req, res) => {
  try {
    const filter = {};
    if (req.query.district) filter.district = req.query.district;
    if (req.query.panchayat) filter.panchayat = req.query.panchayat;
    const villages = await Village.find(filter)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('block', 'name code')
      .populate('gramPanchayat', 'name code')
      .sort({ name: 1 });
    res.json(villages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/villages', async (req, res) => {
  try {
    const { name, code, district, panchayat, block, gramPanchayat } = req.body;
    if (!name || !district || !panchayat) {
      return res.status(400).json({ message: 'Village name, district, and panchayat are required' });
    }
    const created = await Village.create({
      name,
      code,
      district,
      panchayat,
      block: block || null,
      gramPanchayat: gramPanchayat || null,
      createdBy: req.user._id,
    });
    const populated = await Village.findById(created._id)
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('block', 'name code')
      .populate('gramPanchayat', 'name code');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.code === 11000 ? 'Village already exists in this panchayat' : error.message });
  }
});

router.put('/villages/:id', async (req, res) => {
  try {
    const { name, code, district, panchayat, block, gramPanchayat } = req.body;
    const updated = await Village.findByIdAndUpdate(
      req.params.id,
      { name, code, district, panchayat, block: block || null, gramPanchayat: gramPanchayat || null },
      { new: true, runValidators: true }
    )
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .populate('block', 'name code')
      .populate('gramPanchayat', 'name code');
    if (!updated) return res.status(404).json({ message: 'Village not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/villages/:id', async (req, res) => {
  try {
    const deleted = await Village.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Village not found' });
    res.json({ message: 'Village deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= PANCHAYAT EMPLOYEES =================
router.get('/employees', async (req, res) => {
  try {
    const employees = await User.find({ role: 'panchayat' })
      .populate('district', 'name code')
      .populate('panchayat', 'name code')
      .sort({ createdAt: -1 });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/employees', async (req, res) => {
  try {
    const { name, email, phone, district, panchayat, employeeCode, signature } = req.body;
    if (!name || !email || !district || !panchayat) {
      return res.status(400).json({
        message: 'Name, email, district, and panchayat are required',
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const autoPassword = Math.random().toString(36).slice(-8);

    const employee = await User.create({
      name,
      email,
      password: autoPassword,
      phone,
      role: 'panchayat',
      district,
      panchayat,
      employeeCode: employeeCode || `EMP-${Date.now().toString().slice(-5)}`,
      signature: signature || '',
    });

    const populated = await User.findById(employee._id)
      .populate('district', 'name code')
      .populate('panchayat', 'name code');

    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put('/employees/:id', async (req, res) => {
  try {
    const { name, email, password, phone, district, panchayat, employeeCode, isActive, signature } = req.body;
    const employee = await User.findOne({ _id: req.params.id, role: 'panchayat' });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    if (name) employee.name = name;
    if (email) employee.email = email;
    if (phone !== undefined) employee.phone = phone;
    if (district) employee.district = district;
    if (panchayat) employee.panchayat = panchayat;
    if (employeeCode !== undefined) employee.employeeCode = employeeCode;
    if (signature !== undefined) employee.signature = signature;
    if (isActive !== undefined) employee.isActive = isActive;
    if (password && password.trim().length >= 6) {
      employee.password = password;
    }

    await employee.save();

    const populated = await User.findById(employee._id)
      .select('-password')
      .populate('district', 'name code')
      .populate('panchayat', 'name code');

    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/employees/:id', async (req, res) => {
  try {
    const deleted = await User.findOneAndDelete({ _id: req.params.id, role: 'panchayat' });
    if (!deleted) return res.status(404).json({ message: 'Employee not found' });
    res.json({ message: 'Employee deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= BULK UPLOAD (PDF) =================
router.get('/bulk-uploads', async (req, res) => {
  try {
    const uploads = await BulkUpload.find()
      .populate('district', 'name')
      .populate('panchayat', 'name')
      .populate('village', 'name')
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(uploads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/bulk-uploads', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    const { district, panchayat, block, gramPanchayat, pollingCenter, pollingBooth, ward, village } = req.body;
    let extractedPages = 0;
    let extractedTextPreview = '';
    let recordsImported = 0;
    const ext = path.extname(req.file.originalname).toLowerCase();

    if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
      if (!district || !panchayat) {
        return res.status(400).json({ message: 'Please select District and Tahsil before uploading Excel/CSV' });
      }
      const XLSX = (await import('xlsx')).default || (await import('xlsx'));
      const workbook = XLSX.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
      extractedPages = workbook.SheetNames.length;

      const docs = [];
      for (const row of rows) {
        const keys = Object.keys(row);
        const getVal = (patterns) => {
          const k = keys.find((key) => patterns.some((p) => key.toLowerCase().includes(p)));
          return k ? String(row[k]).trim() : '';
        };
        const voterName = getVal(['निर्वाचक', 'elector', 'name', 'नाम']);
        if (!voterName) continue;
        const relativeName = getVal(['पिता', 'पति', 'माता', 'relative']);
        const houseNumber = getVal(['मकान', 'house']);
        const gRaw = getVal(['लिंग', 'gender']);
        const gender = gRaw === 'पु' || gRaw.toLowerCase().startsWith('m') ? 'Male' : gRaw === 'म' || gRaw.toLowerCase().startsWith('f') ? 'Female' : 'Other';
        const ageVal = Number(getVal(['आयु', 'age'])) || 18;

        docs.push({
          voterName,
          relativeName,
          houseNumber,
          gender,
          age: Math.max(18, Math.min(120, ageVal)),
          actionType: 'NEW_ADD',
          status: 'APPROVED',
          district,
          panchayat,
          block: block || null,
          gramPanchayat: gramPanchayat || null,
          pollingCenter: pollingCenter || null,
          pollingBooth: pollingBooth || null,
          ward: ward || null,
          village: village || null,
          addedBy: req.user._id,
        });
      }

      if (docs.length > 0) {
        await NirvachanData.insertMany(docs);
        recordsImported = docs.length;
      }
      extractedTextPreview = `Excel/CSV imported: ${recordsImported} records.`;
    } else {
      try {
        const pdfParse = (await import('pdf-parse/lib/pdf-parse.js')).default;
        const dataBuffer = fs.readFileSync(req.file.path);
        const pdfData = await pdfParse(dataBuffer);
        extractedPages = pdfData.numpages || 0;
        const rawText = (pdfData.text || '').trim();
        extractedTextPreview = rawText.slice(0, 600);

        if (district && panchayat && rawText) {
          const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          const docs = [];
          for (const line of lines) {
            const match = line.match(/^(\d+)\s+(\S+)\s+(.+?)\s+(\S{1,4})\s+(\d{2,3})$/);
            if (match) {
              const parts = match[3].trim().split(/\s+/);
              const mid = Math.ceil(parts.length / 2);
              const voterName = parts.slice(0, mid).join(' ');
              const relativeName = parts.slice(mid).join(' ');
              const gRaw = match[4];
              const gender = gRaw === 'पु' || gRaw === 'M' || gRaw === 'Male' || gRaw.includes('č') ? 'Male' : 'Female';
              docs.push({
                voterName: voterName || match[3],
                relativeName,
                houseNumber: match[2],
                gender,
                age: Math.max(18, Math.min(120, Number(match[5]) || 18)),
                actionType: 'NEW_ADD',
                status: 'APPROVED',
                district,
                panchayat,
                block: block || null,
                gramPanchayat: gramPanchayat || null,
                pollingCenter: pollingCenter || null,
                pollingBooth: pollingBooth || null,
                ward: ward || null,
                village: village || null,
                addedBy: req.user._id,
              });
            }
          }
          if (docs.length > 0) {
            await NirvachanData.insertMany(docs);
            recordsImported = docs.length;
          }
        }
      } catch {
        extractedTextPreview = 'PDF uploaded successfully (text preview unavailable).';
      }
    }

    const record = await BulkUpload.create({
      fileName: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      district: district || null,
      panchayat: panchayat || null,
      village: village || null,
      extractedPages,
      extractedTextPreview,
      recordsImported,
      uploadedBy: req.user._id,
    });

    const populated = await BulkUpload.findById(record._id)
      .populate('district', 'name')
      .populate('panchayat', 'name')
      .populate('village', 'name')
      .populate('uploadedBy', 'name email');

    res.status(201).json({ ...populated.toObject(), importedRecords: typeof docs !== 'undefined' ? docs : [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= MANAGE DATA ADDED BY PANCHAYAT =================
router.get('/nirvachan-data', async (req, res) => {
  try {
    const filter = {};
    if (req.query.district) filter.district = req.query.district;
    if (req.query.panchayat) filter.panchayat = req.query.panchayat;
    if (req.query.village) filter.village = req.query.village;
    if (req.query.addedBy) filter.addedBy = req.query.addedBy;
    if (req.query.actionType) filter.actionType = req.query.actionType;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { voterName: { $regex: req.query.search, $options: 'i' } },
        { epicNumber: { $regex: req.query.search, $options: 'i' } },
        { relativeName: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const data = await NirvachanData.find(filter)
      .populate('district', 'name')
      .populate('block', 'name')
      .populate('panchayat', 'name')
      .populate('pollingCenter', 'name')
      .populate('pollingBooth', 'name')
      .populate('ward', 'wardNumber attachedWard')
      .populate('village', 'name')
      .populate('addedBy', 'name email employeeCode')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/nirvachan-data/:id', async (req, res) => {
  try {
    const { status, remarks, voterName, relativeName, age, gender, epicNumber, houseNumber } = req.body;
    const record = await NirvachanData.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });

    if (status) {
      record.status = status;
      record.reviewedBy = req.user._id;
      record.reviewedAt = new Date();
    }
    if (remarks !== undefined) record.remarks = remarks;
    if (voterName) record.voterName = voterName;
    if (relativeName !== undefined) record.relativeName = relativeName;
    if (age !== undefined) record.age = age;
    if (gender) record.gender = gender;
    if (epicNumber !== undefined) record.epicNumber = epicNumber;
    if (houseNumber !== undefined) record.houseNumber = houseNumber;
    record.updatedBy = req.user._id;

    await record.save();

    const populated = await NirvachanData.findById(record._id)
      .populate('district', 'name')
      .populate('panchayat', 'name')
      .populate('village', 'name')
      .populate('addedBy', 'name email employeeCode')
      .populate('reviewedBy', 'name');

    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/nirvachan-data/:id', async (req, res) => {
  try {
    const deleted = await NirvachanData.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

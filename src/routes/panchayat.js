import express from 'express';
import { protect, panchayatOnly } from '../middleware/auth.js';
import Village from '../models/Village.js';
import Block from '../models/Block.js';
import GramPanchayat from '../models/GramPanchayat.js';
import PollingCenter from '../models/PollingCenter.js';
import PollingBooth from '../models/PollingBooth.js';
import Ward from '../models/Ward.js';
import NirvachanData from '../models/NirvachanData.js';

const router = express.Router();

router.use(protect, panchayatOnly);

// GET /api/panchayat/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const panchayatId = req.user.panchayat?._id || req.user.panchayat;
    if (!panchayatId) {
      return res.status(400).json({ message: 'No Panchayat assigned to this employee' });
    }

    const [
      totalVillages,
      totalPanchayatRecords,
      myRecordsCount,
      newAddCount,
      marriedRemoveCount,
      dieRemoveCount,
      pendingCount,
      approvedCount,
      recentRecords,
    ] = await Promise.all([
      Village.countDocuments({ panchayat: panchayatId }),
      NirvachanData.countDocuments({ panchayat: panchayatId }),
      NirvachanData.countDocuments({ panchayat: panchayatId, addedBy: req.user._id }),
      NirvachanData.countDocuments({ panchayat: panchayatId, actionType: 'NEW_ADD' }),
      NirvachanData.countDocuments({ panchayat: panchayatId, actionType: 'MARRIED_REMOVE' }),
      NirvachanData.countDocuments({ panchayat: panchayatId, actionType: 'DIE_REMOVE' }),
      NirvachanData.countDocuments({ panchayat: panchayatId, status: 'PENDING' }),
      NirvachanData.countDocuments({ panchayat: panchayatId, status: 'APPROVED' }),
      NirvachanData.find({ panchayat: panchayatId })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('village', 'name')
        .populate('addedBy', 'name employeeCode'),
    ]);

    res.json({
      stats: {
        totalVillages,
        totalPanchayatRecords,
        myRecordsCount,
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

// GET /api/panchayat/masters
router.get('/masters', async (req, res) => {
  try {
    const districtId = req.user.district?._id || req.user.district;
    const panchayatId = req.user.panchayat?._id || req.user.panchayat;
    const [blocks, gramPanchayats, pollingCenters, pollingBooths, wards, villages] = await Promise.all([
      Block.find({ district: districtId }).sort({ name: 1 }),
      GramPanchayat.find({ district: districtId }).sort({ name: 1 }),
      PollingCenter.find({ panchayat: panchayatId }).sort({ name: 1 }),
      PollingBooth.find({ panchayat: panchayatId }).sort({ name: 1 }),
      Ward.find({ panchayat: panchayatId }).sort({ wardNumber: 1 }),
      Village.find({ panchayat: panchayatId }).sort({ name: 1 }),
    ]);
    res.json({ blocks, gramPanchayats, pollingCenters, pollingBooths, wards, villages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/panchayat/villages
router.get('/villages', async (req, res) => {
  try {
    const panchayatId = req.user.panchayat?._id || req.user.panchayat;
    const villages = await Village.find({ panchayat: panchayatId }).sort({ name: 1 });
    res.json(villages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/panchayat/nirvachan-data
router.get('/nirvachan-data', async (req, res) => {
  try {
    const panchayatId = req.user.panchayat?._id || req.user.panchayat;
    const filter = { panchayat: panchayatId };

    if (req.query.village) filter.village = req.query.village;
    if (req.query.actionType) filter.actionType = req.query.actionType;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.onlyMine === 'true') filter.addedBy = req.user._id;
    if (req.query.search) {
      filter.$or = [
        { voterName: { $regex: req.query.search, $options: 'i' } },
        { epicNumber: { $regex: req.query.search, $options: 'i' } },
        { houseNumber: { $regex: req.query.search, $options: 'i' } },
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
      .sort({ createdAt: -1 });

    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/panchayat/nirvachan-data
router.post('/nirvachan-data', async (req, res) => {
  try {
    const districtId = req.user.district?._id || req.user.district;
    const panchayatId = req.user.panchayat?._id || req.user.panchayat;

    if (!districtId || !panchayatId) {
      return res.status(400).json({ message: 'Employee is not assigned to a District/Panchayat' });
    }

    const {
      voterName,
      relativeName,
      relationType,
      age,
      gender,
      epicNumber,
      houseNumber,
      mobile,
      actionType,
      remarks,
      block,
      pollingCenter,
      pollingBooth,
      ward,
      attachedWard,
      village,
    } = req.body;

    if (!voterName || !actionType) {
      return res.status(400).json({ message: 'Voter name and action type are required' });
    }

    const record = await NirvachanData.create({
      voterName,
      relativeName,
      relationType,
      age: age || 18,
      gender,
      epicNumber,
      houseNumber,
      mobile,
      actionType,
      remarks,
      district: districtId,
      block: block || null,
      panchayat: panchayatId,
      pollingCenter: pollingCenter || null,
      pollingBooth: pollingBooth || null,
      ward: ward || null,
      attachedWard: attachedWard || '',
      village: village || null,
      addedBy: req.user._id,
      status: 'PENDING',
    });

    const populated = await NirvachanData.findById(record._id)
      .populate('district', 'name')
      .populate('panchayat', 'name')
      .populate('village', 'name')
      .populate('addedBy', 'name email employeeCode');

    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/panchayat/nirvachan-data/:id
router.put('/nirvachan-data/:id', async (req, res) => {
  try {
    const panchayatId = req.user.panchayat?._id || req.user.panchayat;
    const record = await NirvachanData.findOne({ _id: req.params.id, panchayat: panchayatId });

    if (!record) return res.status(404).json({ message: 'Record not found' });
    if (record.addedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit records you added' });
    }
    if (record.status !== 'PENDING') {
      return res.status(400).json({ message: 'Cannot edit a record already reviewed by Admin' });
    }

    const fields = [
      'voterName',
      'relativeName',
      'relationType',
      'age',
      'gender',
      'epicNumber',
      'houseNumber',
      'mobile',
      'actionType',
      'remarks',
      'village',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) record[f] = req.body[f];
    });
    record.updatedBy = req.user._id;

    await record.save();

    const populated = await NirvachanData.findById(record._id)
      .populate('district', 'name')
      .populate('panchayat', 'name')
      .populate('village', 'name')
      .populate('addedBy', 'name email employeeCode');

    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/panchayat/nirvachan-data/:id
router.delete('/nirvachan-data/:id', async (req, res) => {
  try {
    const panchayatId = req.user.panchayat?._id || req.user.panchayat;
    const record = await NirvachanData.findOne({ _id: req.params.id, panchayat: panchayatId });

    if (!record) return res.status(404).json({ message: 'Record not found' });
    if (record.addedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete records you added' });
    }
    if (record.status !== 'PENDING') {
      return res.status(400).json({ message: 'Cannot delete a record already reviewed by Admin' });
    }

    await record.deleteOne();
    res.json({ message: 'Record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

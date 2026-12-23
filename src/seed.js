import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from './models/User.js';
import District from './models/District.js';
import Panchayat from './models/Panchayat.js';
import Village from './models/Village.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    let admin = await User.findOne({ email: 'admin@nirvachan.com' });
    if (!admin) {
      admin = await User.create({
        name: 'System Admin',
        email: 'admin@nirvachan.com',
        password: 'admin123',
        phone: '9999999999',
        role: 'admin',
      });
      console.log('Created default Admin: admin@nirvachan.com / admin123');
    } else {
      console.log('Admin already exists: admin@nirvachan.com');
    }

    // Seed sample District, Panchayat, Village, and Panchayat Employee if none exist
    const distCount = await District.countDocuments();
    if (distCount === 0) {
      const district = await District.create({
        name: 'Lucknow',
        code: 'LKO',
        state: 'Uttar Pradesh',
        createdBy: admin._id,
      });

      const panchayat = await Panchayat.create({
        name: 'Bakshi Ka Talab',
        code: 'BKT-01',
        district: district._id,
        createdBy: admin._id,
      });

      await Village.create([
        { name: 'Rampur', code: 'V-01', district: district._id, panchayat: panchayat._id, createdBy: admin._id },
        { name: 'Sitapur Kalan', code: 'V-02', district: district._id, panchayat: panchayat._id, createdBy: admin._id },
      ]);

      await User.create({
        name: 'Ramesh Kumar',
        email: 'panchayat@nirvachan.com',
        password: 'user123',
        phone: '9876543210',
        role: 'panchayat',
        district: district._id,
        panchayat: panchayat._id,
        employeeCode: 'EMP-1001',
      });

      console.log('Created sample District, Panchayat, Villages & Employee: panchayat@nirvachan.com / user123');
    }

    await mongoose.disconnect();
    console.log('Seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();

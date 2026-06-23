const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();

// Import models
const User = require('./models/User');
const Admin = require('./models/Admin');
const Report = require('./models/Report');

// Your MongoDB connection
const MONGODB_URI = 'mongodb+srv://gowsik977_db_user:gowsik123@cluster1.t4w8mul.mongodb.net/civicconnect_db?retryWrites=true&w=majority&appName=Cluster1';

// Sample data
const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data (optional)
    await User.deleteMany({});
    await Admin.deleteMany({});
    await Report.deleteMany({});
    console.log('🗑️ Cleared existing data');

    // Create Super Admin
    const superAdmin = await Admin.create({
      name: 'Super Admin',
      email: 'superadmin@civicconnect.gov.in',
      password: 'Super@1234',
      department: 'Super Admin',
      role: 'superadmin',
      phone: '9876543210',
      isActive: true
    });
    console.log('✅ Super Admin created');

    // Create Department Admins
    const departments = [
      { name: 'Public Works Department', email: 'pwd.admin@civicconnect.gov.in', password: 'PWD@1234' },
      { name: 'Water Supply Department', email: 'water.admin@civicconnect.gov.in', password: 'WATER@1234' },
      { name: 'Electricity Board', email: 'electric.admin@civicconnect.gov.in', password: 'POWER@1234' },
      { name: 'Sanitation Department', email: 'sanitation.admin@civicconnect.gov.in', password: 'CLEAN@1234' },
      { name: 'Traffic Management', email: 'traffic.admin@civicconnect.gov.in', password: 'TRAFFIC@1234' },
      { name: 'Parks & Recreation', email: 'parks.admin@civicconnect.gov.in', password: 'PARKS@1234' },
      { name: 'Municipal Office', email: 'municipal.admin@civicconnect.gov.in', password: 'MUNI@1234' }
    ];

    for (const dept of departments) {
      await Admin.create({
        name: dept.name,
        email: dept.email,
        password: dept.password,
        department: dept.name,
        role: 'admin',
        phone: '9876543210',
        isActive: true
      });
    }
    console.log('✅ Department Admins created');

    // Create sample citizen
    const citizen = await User.create({
      name: 'Citizen User',
      email: 'citizen@example.com',
      password: 'Citizen@123',
      phone: '9876543210',
      gender: 'male',
      verified: true
    });
    console.log('✅ Sample Citizen created');

    // Create sample reports
    const sampleReports = [
      {
        id: 'CIVIC-2024-0001',
        title: 'Pothole on Main Street',
        description: 'Large pothole near the intersection causing traffic issues and vehicle damage',
        category: 'Roads & Infrastructure',
        location: 'Main Street, Downtown',
        locationText: 'Main Street, Downtown',
        latitude: 23.6345,
        longitude: 85.3803,
        department: 'Public Works Department',
        status: 'Submitted',
        priority: 'high',
        userId: citizen._id
      },
      {
        id: 'CIVIC-2024-0002',
        title: 'Broken Street Light',
        description: 'Street light not working on Oak Avenue causing safety concerns at night',
        category: 'Electricity & Power',
        location: 'Oak Avenue, Residential Area',
        locationText: 'Oak Avenue, Residential Area',
        latitude: 23.6400,
        longitude: 85.3900,
        department: 'Electricity Board',
        status: 'In Progress',
        priority: 'medium',
        userId: citizen._id,
        assignedAt: new Date(),
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'CIVIC-2024-0003',
        title: 'Garbage Not Collected',
        description: 'Garbage has not been collected for 3 days in our neighborhood causing health concerns',
        category: 'Sanitation & Waste',
        location: 'Maple Street, Suburb',
        locationText: 'Maple Street, Suburb',
        latitude: 23.6300,
        longitude: 85.3700,
        department: 'Sanitation Department',
        status: 'Resolved',
        priority: 'medium',
        userId: citizen._id,
        completionPhoto: 'https://via.placeholder.com/400x300/10B981/FFFFFF?text=Completion+Photo',
        workDescription: 'Garbage collected and area cleaned. New bins installed.',
        completedBy: 'Sanitation Department',
        completionDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      }
    ];

    for (const report of sampleReports) {
      await Report.create(report);
    }
    console.log('✅ Sample Reports created');

    // Print summary
    console.log('\n📊 Database seeded successfully!');
    console.log('====================================');
    console.log(`👤 Users: ${await User.countDocuments()}`);
    console.log(`👨‍💼 Admins: ${await Admin.countDocuments()}`);
    console.log(`📋 Reports: ${await Report.countDocuments()}`);
    console.log('\n🔑 Login Credentials:');
    console.log('====================================');
    console.log('Super Admin:');
    console.log('  Email: superadmin@civicconnect.gov.in');
    console.log('  Password: Super@1234');
    console.log('\nDepartment Admins:');
    console.log('  Email: pwd.admin@civicconnect.gov.in');
    console.log('  Password: PWD@1234');
    console.log('\nCitizen:');
    console.log('  Email: citizen@example.com');
    console.log('  Password: Citizen@123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

// Run seed
seedData();
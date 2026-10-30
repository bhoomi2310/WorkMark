import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';

dotenv.config();

const testBackend = async () => {
  try {
    console.log('🛡️  Testing SkillGuard Backend Configuration...\n');

    // Test environment variables
    console.log('📋 Checking Environment Variables:');
    const requiredVars = ['MONGODB_URI', 'JWT_SECRET'];
    const aiVars = ['AZURE_OPENAI_ENDPOINT', 'AZURE_OPENAI_API_KEY', 'AZURE_OPENAI_DEPLOYMENT_NAME'];
    
    let allRequiredGood = true;
    requiredVars.forEach(varName => {
      if (process.env[varName]) {
        console.log(`  ✅ ${varName}: Configured`);
      } else {
        console.log(`  ❌ ${varName}: MISSING`);
        allRequiredGood = false;
      }
    });

    console.log('\n🤖 AI Engine Mode:');
    if (process.env.AI_MOCK === 'true') {
      console.log('  ✅ AI_MOCK=true: Running with deterministic, realistic mock fixtures (no Azure charges).');
    } else {
      console.log('  ⚡ AI_MOCK=false: Running live Azure OpenAI pipeline.');
      aiVars.forEach(v => {
        if (process.env[v]) {
          console.log(`    ✅ ${v}: Configured`);
        } else {
          console.log(`    ⚠️  ${v}: Not set`);
        }
      });
    }

    if (!allRequiredGood) {
      console.log('\n❌ Missing required database or auth environment variables.');
      process.exit(1);
    }

    // Attempt MongoDB connection test
    console.log('\n🔌 Testing Database Connection...');
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log('  ✅ MongoDB connected successfully');

      const userCount = await User.countDocuments();
      console.log(`  ✅ Database responsive (${userCount} users found)`);
      await mongoose.disconnect();
    } catch (dbErr) {
      console.log(`  ⚠️  Database connection could not be established: ${dbErr.message}`);
      console.log('     (Ensure your local mongod is running or paste your MongoDB Atlas URI in backend/.env)');
    }

    console.log('\n✅ SkillGuard backend test checklist completed!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Backend test failed:', error.message);
    process.exit(1);
  }
};

testBackend();

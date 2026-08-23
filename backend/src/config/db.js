import mongoose from 'mongoose';

/**
 * Connect to MongoDB database
 */
export const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/university_portal';
    
    const conn = await mongoose.connect(mongoURI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Connection event listeners
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected');
    });

    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    console.error('\n💡 Troubleshooting tips:');
    console.error('   1. Make sure MongoDB is running: mongod');
    console.error('   2. Or use MongoDB Atlas cloud (see .env.example)');
    console.error('   3. Check your MONGODB_URI in .env file\n');
    throw error;
  }
};

/**
 * Database configuration object
 */
export const dbConfig = {
  // Connection retry settings
  reconnectTries: 5,
  reconnectInterval: 1000,
  
  // Pool settings
  poolSize: 10,
  bufferMaxEntries: 0,
  
  // Use native parser for better performance
  useNewUrlParser: true,
  useUnifiedTopology: true,
};

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Use MongoDB URI from environment or default to local MongoDB
    let mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/inventory';
    
    if (!process.env.MONGO_URI) {
      console.log('⚠️  No MONGO_URI found in .env, using default: mongodb://localhost:27017/inventory');
      console.log('💡 Create a .env file with MONGO_URI for production use\n');
    } else {
      // Fix MongoDB Atlas connection string format
      const dbName = process.env.DB_NAME || 'inventory';
      
      // If URI has /?appName=something, fix the format
      if (mongoURI.includes('/?appName=')) {
        // Remove appName parameter and add database name to path
        mongoURI = mongoURI.replace(/\?appName=[^&]*/, '');
        // Add database name before any remaining query params
        if (mongoURI.includes('?')) {
          mongoURI = mongoURI.replace(/\/(\?)/, `/${dbName}$1`);
        } else {
          mongoURI = mongoURI.replace(/\/(\?|$)/, `/${dbName}$1`);
        }
      }
      // If URI ends with /? or just / (no database name), add it
      else if (mongoURI.match(/\/\?/) || (mongoURI.endsWith('/') && !mongoURI.match(/\/[^\/\?]+\?/))) {
        mongoURI = mongoURI.replace(/\/(\?|$)/, `/${dbName}$1`);
      }
      
      // Ensure retryWrites is enabled for Atlas
      if (mongoURI.includes('mongodb+srv://')) {
        if (!mongoURI.includes('retryWrites')) {
          mongoURI += (mongoURI.includes('?') ? '&' : '?') + 'retryWrites=true&w=majority';
        }
      }
    }

    console.log('🔌 Connecting to MongoDB...');
    // Mongoose 8.x connection options
    const conn = await mongoose.connect(mongoURI);

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
    console.log(`📦 Database: ${conn.connection.name}`);
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.error('\n💡 Troubleshooting:');
    
    if (err.message.includes('authentication') || err.message.includes('bad auth')) {
      console.error('   Authentication Error - Please verify:');
      console.error('   1. Username and password in .env file are correct');
      console.error('   2. Database user exists in MongoDB Atlas');
      console.error('   3. User has proper database access permissions');
      console.error('   4. IP address is whitelisted in MongoDB Atlas');
      console.error('      → Go to Network Access in Atlas and add 0.0.0.0/0 (all IPs) or your current IP');
    } else if (err.message.includes('ENOTFOUND') || err.message.includes('getaddrinfo')) {
      console.error('   Network Error - Please check:');
      console.error('   1. Internet connection is working');
      console.error('   2. MongoDB Atlas cluster is running');
      console.error('   3. Connection string hostname is correct');
    } else {
      console.error('   1. Make sure MongoDB is installed and running');
      console.error('   2. For local MongoDB: Start the service (mongod or MongoDB service)');
      console.error('   3. Create a .env file with: MONGO_URI=mongodb://localhost:27017/inventory');
      console.error('   4. For MongoDB Atlas: Use your connection string from the Atlas dashboard');
      console.error('   5. Check if the port 27017 is accessible');
    }
    console.error('');
    process.exit(1);
  }
};

module.exports = connectDB;
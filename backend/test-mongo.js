const mongoose = require('mongoose');
const uri = 'mongodb://localhost:27017/smartchat_auth';
mongoose.connect(uri)
  .then(() => {
    console.log('MongoDB is reachable!');
    process.exit(0);
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

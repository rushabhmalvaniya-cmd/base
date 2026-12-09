require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const role of User.ROLES) {
    const email = `${role}@demo.com`;
    if (!(await User.findOne({ email }))) {
      await User.create({ name: `Demo ${role}`, email, password: 'Pass@1234', role });
      console.log('created', email);
    }
  }
  await mongoose.disconnect();
})();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const sign = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  university: u.university,
  institutionType: u.institutionType,
  phone: u.phone,
  address: u.address,
  city: u.city,
  state: u.state,
  pincode: u.pincode,
  collegeEmail: u.collegeEmail,
});

// only these can be changed by the user themselves
const EDITABLE = ['name', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'collegeEmail'];

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !user.isActive || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.me = (req, res) => res.json({ user: publicUser(req.user) });

// logged-in user edits their own profile
exports.updateMe = async (req, res) => {
  try {
    const updates = {};
    for (const key of EDITABLE) {
      if (typeof req.body[key] === 'string') updates[key] = req.body[key].trim();
    }
    if ('name' in updates && !updates.name) {
      return res.status(400).json({ message: 'Name cannot be empty' });
    }
    if ('email' in updates && !updates.email) {
      return res.status(400).json({ message: 'Email cannot be empty' });
    }
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });
    res.json({ user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ message: err.code === 11000 ? 'Email already exists' : err.message });
  }
};

// admin / superadmin creates users
exports.register = async (req, res) => {
  try {
    const { name, email, password, role = 'student' } = req.body;
    if (['admin', 'superadmin'].includes(role) && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: 'Only superadmin can create admins' });
    }
    const user = await User.create({ name, email, password, role });
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ message: err.code === 11000 ? 'Email already exists' : err.message });
  }
};
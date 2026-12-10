const User = require('../models/User');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

// only these columns can be sorted (and each has an index-friendly shape)
const SORTABLE = ['name', 'email', 'role', 'createdAt'];

// builds the MongoDB filter from ?q= &role= &status=
const buildFilter = ({ q, role, status }) => {
  const filter = {};

  const term = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  if (term) {
    const rx = new RegExp(escapeRegex(term), 'i'); // escaped -> user input can't break the regex
    filter.$or = [{ name: rx }, { email: rx }, { collegeEmail: rx }, { phone: rx }];
  }

  if (role && User.ROLES.includes(role)) filter.role = role;

  // $ne:false so older users that have no isActive field still count as active
  if (status === 'active') filter.isActive = { $ne: false };
  if (status === 'inactive') filter.isActive = false;

  return filter;
};

const toRow = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  isActive: u.isActive !== false,
  phone: u.phone,
  collegeEmail: u.collegeEmail,
  createdAt: u.createdAt,
});

// GET /api/users?q=&role=&status=&page=1&limit=25&sortBy=createdAt&order=desc
exports.listUsers = async (req, res) => {
  try {
    const { q, role, status, sortBy, order } = req.query;

    const limit = Math.min(Math.max(toInt(req.query.limit, 25), 1), 100);
    const filter = buildFilter({ q, role, status });

    const total = await User.countDocuments(filter);
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    // asking for a page past the end gives the last page instead of an empty list
    const page = Math.min(Math.max(toInt(req.query.page, 1), 1), totalPages);

    const field = SORTABLE.includes(sortBy) ? sortBy : 'createdAt';
    const dir = order === 'asc' ? 1 : -1;
    // _id as tie-breaker keeps page 1, 2, 3 stable when many rows share the same value
    const sort = { [field]: dir, _id: dir };

    const users = await User.find(filter)
      .select('name email role isActive phone collegeEmail createdAt')
      .collation({ locale: 'en', strength: 2 }) // "anil" and "Anil" sort together
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    res.json({ users: users.map(toRow), page, limit, total, totalPages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/search?q=  -> small list for the global search popup
exports.searchUsers = async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) return res.json({ users: [] });

    const users = await User.find(buildFilter({ q, role: req.query.role }))
      .select('name email role isActive')
      .sort({ name: 1 })
      .limit(6)
      .lean();

    res.json({ users: users.map(toRow) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
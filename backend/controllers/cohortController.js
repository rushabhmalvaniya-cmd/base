const mongoose = require('mongoose');
const Cohort = require('../models/Cohort');
const User = require('../models/User');
const crypto = require('crypto');
const COHORT_TYPES = ['general', 'udp', 'rm']; // keep in sync with the model and frontend config/cohort.js

const podSettings = (b) => {
  const min = Math.max(1, Math.min(20, parseInt(b.podMin, 10) || 1));
  const max = Math.max(min, Math.min(30, parseInt(b.podMax, 10) || 5));
  return { podMin: min, podMax: max, podFormOpen: b.podFormOpen !== false, podEditOpen: b.podEditOpen === true };
};

const { STAFF_ROLES, FEATURES } = Cohort;
const ADMIN_ROLES = ['admin', 'superadmin'];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);

const cleanRoles = (v) =>
  Array.isArray(v) ? [...new Set(v.filter((r) => STAFF_ROLES.includes(r)))] : [];

const cleanFeatures = (v) => {
  const out = {};
  if (v && typeof v === 'object') {
    for (const k of FEATURES) if (k in v) out[k] = Boolean(v[k]);
  }
  return out;
};

// list rows with member counts, without sending the whole members array
const summarize = (match, { sort, skip = 0, limit = 100 }) =>
  Cohort.aggregate([
    { $match: match },
    { $sort: sort },
    { $skip: skip },
    { $limit: limit },
    {
      $project: {
        name: 1,
        description: 1,
        academicYear: 1,
        program: 1,
        semester: 1,
        type: 1,
        status: 1,
        staffRoles: 1,
        features: 1,
        createdAt: 1,
        memberCount: { $size: '$members' },
        studentCount: {
          $size: {
            $filter: {
              input: '$members',
              as: 'm',
              cond: { $and: [{ $eq: ['$$m.role', 'student'] }, { $ne: ['$$m.status', 'withdrawn'] }] },
            },
          },
        },
      },
    },
  ]).collation({ locale: 'en', strength: 2 });

const toRow = (c) => ({ ...c, id: String(c._id), _id: undefined });

const toDetail = (c) => ({
  id: String(c._id),
  name: c.name,
  description: c.description,
  academicYear: c.academicYear,
  program: c.program || '',
  semester: c.semester || '',
  type: c.type || 'general',
  podMin: c.podMin ?? 1,
  podMax: c.podMax ?? 5,
  podFormOpen: c.podFormOpen !== false,
  podEditOpen: c.podEditOpen === true,
  status: c.status,
  staffRoles: c.staffRoles,
  features: c.features,
  createdAt: c.createdAt,
  members: (c.members || [])
    .filter((m) => m.user)
    .map((m) => ({
      userId: String(m.user._id),
      name: m.user.name,
      email: m.user.email,
      enrollmentNo: m.user.enrollmentNo || '',
      role: m.role,
      isActive: m.user.isActive !== false,
      semester: m.semester || '',
      division: m.division || '',
      rollNumber: m.rollNumber || '',
      status: m.status || 'active',
      statusNote: m.statusNote || '',
      statusAt: m.statusAt || null,
      addedAt: m.addedAt,
    })),
});

const badId = (res) => res.status(404).json({ message: 'Cohort not found' });

// GET /api/cohorts?q=&status=&page=&limit=&sortBy=&order=   (admin)
exports.listCohorts = async (req, res) => {
  try {
    const { q, status, sortBy, order } = req.query;
    const limit = Math.min(Math.max(toInt(req.query.limit, 25), 1), 100);

    const match = {};
    const term = typeof q === 'string' ? q.trim().slice(0, 100) : '';
    if (term) match.name = new RegExp(escapeRegex(term), 'i');
    if (['active', 'archived'].includes(status)) match.status = status;

    const total = await Cohort.countDocuments(match);
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    const page = Math.min(Math.max(toInt(req.query.page, 1), 1), totalPages);

    const field = ['name', 'createdAt'].includes(sortBy) ? sortBy : 'createdAt';
    const dir = order === 'asc' ? 1 : -1;

    const rows = await summarize(match, {
      sort: { [field]: dir, _id: dir },
      skip: (page - 1) * limit,
      limit,
    });
    res.json({ rows: rows.map(toRow), page, limit, total, totalPages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/cohorts/mine   (every role: cohorts I am a member of)
exports.listMine = async (req, res) => {
  try {
    const rows = await summarize(
      { 'members.user': req.user._id, status: 'active' },
      { sort: { name: 1, _id: 1 } }
    );
    res.json({ rows: rows.map(toRow) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/cohorts/:id   (admin, or a member of this cohort)
exports.getCohort = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
    const cohort = await Cohort.findById(req.params.id)
      .populate('members.user', 'name email isActive enrollmentNo')
      .lean();
    if (!cohort) return badId(res);

    const mine = cohort.members.find((m) => m.user && String(m.user._id) === String(req.user._id));
    if (!ADMIN_ROLES.includes(req.user.role) && !mine) {
      return res.status(403).json({ message: 'You are not part of this cohort' });
    }
    const detail = toDetail(cohort);
    const isStudent = !ADMIN_ROLES.includes(req.user.role) && mine?.role === 'student';

    if (isStudent) {
      // students never get the member list, only their own row
      detail.members = detail.members.filter((m) => m.userId === String(req.user._id));
    } else {
      // admin / staff: the secret for the shared pod-form link (created on first view)
      let token = cohort.podFormToken;
      if (!token) {
        await Cohort.updateOne(
          { _id: cohort._id, podFormToken: { $in: [null, ''] } },
          { $set: { podFormToken: crypto.randomBytes(9).toString('hex') } }
        );
        token = (await Cohort.findById(cohort._id).select('podFormToken').lean()).podFormToken;
      }
      detail.podFormToken = token;
    }

    res.json({ cohort: detail, myRole: mine?.role ?? null });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/cohorts   (admin)
exports.createCohort = async (req, res) => {
  try {
    const name = str(req.body.name, 120);
    if (!name) return res.status(400).json({ message: 'Cohort name is required' });

    const staffRoles = cleanRoles(req.body.staffRoles);
    if (!staffRoles.length) {
      return res.status(400).json({ message: 'Select at least one: mentor, guide or supervisor' });
    }

    const cohort = await Cohort.create({
      name,
      description: str(req.body.description, 1000) ?? '',
      academicYear: str(req.body.academicYear, 40) ?? '',
      program: str(req.body.program, 40) ?? '',
      semester: str(req.body.semester, 20) ?? '',
      type: COHORT_TYPES.includes(req.body.type) ? req.body.type : 'general',
      ...podSettings(req.body),
      staffRoles,
      features: cleanFeatures(req.body.features),
      createdBy: req.user._id,
    });
    res.status(201).json({ cohort: { id: String(cohort._id) } });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PATCH /api/cohorts/:id   (admin)
exports.updateCohort = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
    const cohort = await Cohort.findById(req.params.id);
    if (!cohort) return badId(res);

    if (typeof req.body.name === 'string') {
      const name = req.body.name.trim().slice(0, 120);
      if (!name) return res.status(400).json({ message: 'Cohort name cannot be empty' });
      cohort.name = name;
    }
    if (typeof req.body.description === 'string') cohort.description = str(req.body.description, 1000);
    if (typeof req.body.academicYear === 'string') cohort.academicYear = str(req.body.academicYear, 40);
    if (typeof req.body.program === 'string') cohort.program = str(req.body.program, 40);
    if (typeof req.body.semester === 'string') cohort.semester = str(req.body.semester, 20);
    if (COHORT_TYPES.includes(req.body.type)) cohort.type = req.body.type;
     if (['podMin', 'podMax', 'podFormOpen', 'podEditOpen'].some((k) => req.body[k] !== undefined)) {
      cohort.set(
        podSettings({
          podMin: cohort.podMin,
          podMax: cohort.podMax,
          podFormOpen: cohort.podFormOpen,
          podEditOpen: cohort.podEditOpen,
          ...req.body,
        })
      );
    }
    if (['active', 'archived'].includes(req.body.status)) cohort.status = req.body.status;

    if ('staffRoles' in req.body) {
      const roles = cleanRoles(req.body.staffRoles);
      if (!roles.length) {
        return res.status(400).json({ message: 'Select at least one: mentor, guide or supervisor' });
      }
      // cannot switch off a staff role that still has people in it
      const blocked = [
        ...new Set(
          cohort.members.filter((m) => m.role !== 'student' && !roles.includes(m.role)).map((m) => m.role)
        ),
      ];
      if (blocked.length) {
        return res.status(400).json({ message: `Remove the ${blocked.join(', ')} members first` });
      }
      cohort.staffRoles = roles;
    }

    for (const [k, v] of Object.entries(cleanFeatures(req.body.features))) {
      cohort.set(`features.${k}`, v);
    }

    await cohort.save();
    res.json({ cohort: { id: String(cohort._id) } });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/cohorts/:id   (admin)
exports.deleteCohort = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
    const gone = await Cohort.findByIdAndDelete(req.params.id);
    if (!gone) return badId(res);
    res.json({ message: 'Cohort deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/cohorts/:id/members   body: { userIds: [] }   (admin)
// body: { userIds: [], role? } role = cohort role for staff (mentor | guide | supervisor).
exports.addMembers = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
    const ids = Array.isArray(req.body.userIds)
      ? [...new Set(req.body.userIds.map(String))].filter((i) => mongoose.isValidObjectId(i)).slice(0, 200)
      : [];
    if (!ids.length) return res.status(400).json({ message: 'Pick at least one user' });

    const cohort = await Cohort.findById(req.params.id);
    if (!cohort) return badId(res);

    const users = await User.find({ _id: { $in: ids }, isActive: { $ne: false } }).select('name role');
    const existing = new Set(cohort.members.map((m) => String(m.user)));
    const added = [];
    const skipped = [];

    // staff can take any enabled staff role (body.role), default = their account role
    const asRole = STAFF_ROLES.includes(req.body.role) ? req.body.role : null;

    for (const u of users) {
      if (existing.has(String(u._id))) {
        skipped.push({ name: u.name, reason: 'Already in this cohort' });
        continue;
      }

      let role = 'student';
      if (u.role !== 'student') {
        if (!STAFF_ROLES.includes(u.role)) {
          skipped.push({ name: u.name, reason: 'Admin accounts cannot join a cohort' });
          continue;
        }
        role = asRole || (cohort.staffRoles.includes(u.role) ? u.role : cohort.staffRoles[0]);
        if (!cohort.staffRoles.includes(role)) {
          skipped.push({ name: u.name, reason: `${role} is not enabled in this cohort` });
          continue;
        }
      }

      cohort.members.push({
        user: u._id,
        role,
        ...(role === 'student' ? { semester: cohort.semester || '' } : {}),
      });
      added.push(u.name);
    }

    if (added.length) await cohort.save();
    res.json({ added: added.length, skipped });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/cohorts/:id/members/:userId   (admin)
exports.removeMember = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
    const cohort = await Cohort.findById(req.params.id);
    if (!cohort) return badId(res);

    const before = cohort.members.length;
    cohort.members = cohort.members.filter((m) => String(m.user) !== req.params.userId);
    if (cohort.members.length === before) {
      return res.status(404).json({ message: 'Member not found in this cohort' });
    }
    await cohort.save();
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PATCH /api/cohorts/:id/members/:userId   (admin)
// body: semester, division, rollNumber, status ('active' | 'withdrawn'), statusNote
exports.updateMember = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
    const cohort = await Cohort.findById(req.params.id);
    if (!cohort) return badId(res);

    const member = cohort.members.find((m) => String(m.user) === req.params.userId);
    if (!member) return res.status(404).json({ message: 'Member not found in this cohort' });
    // staff: only the cohort role can change (one person can be guide here, mentor elsewhere)
    if (member.role !== 'student') {
      const next = req.body.role;
      if (!STAFF_ROLES.includes(next)) {
        return res.status(400).json({ message: 'Pick mentor, guide or supervisor' });
      }
      if (!cohort.staffRoles.includes(next)) {
        return res.status(400).json({ message: `${next} is not enabled in this cohort` });
      }
      member.role = next;
      await cohort.save();
      return res.json({ message: 'Role updated' });
    }

    const division = typeof req.body.division === 'string' ? str(req.body.division, 20) : member.division || '';
    const rollNumber =
      typeof req.body.rollNumber === 'string' ? str(req.body.rollNumber, 20) : member.rollNumber || '';
    const current = member.status || 'active';
    const nextStatus = ['active', 'withdrawn'].includes(req.body.status) ? req.body.status : current;

    if (rollNumber && nextStatus !== 'withdrawn') {
      const clash = cohort.members.find(
        (m) =>
          m.role === 'student' &&
          String(m.user) !== req.params.userId &&
          m.status !== 'withdrawn' &&
          (m.rollNumber || '').toLowerCase() === rollNumber.toLowerCase() &&
          (m.division || '').toLowerCase() === division.toLowerCase()
      );
      if (clash) {
        return res.status(400).json({
          message: `Roll ${rollNumber}${division ? ` in division ${division}` : ''} is already taken`,
        });
      }
    }

    member.division = division;
    member.rollNumber = rollNumber;
    if (typeof req.body.semester === 'string') member.semester = str(req.body.semester, 20);
    if (nextStatus !== current) {
      member.status = nextStatus;
      member.statusAt = new Date();
    }
    if (nextStatus === 'withdrawn') {
      if (typeof req.body.statusNote === 'string') member.statusNote = str(req.body.statusNote, 200);
    } else {
      member.statusNote = '';
    }

    await cohort.save();
    res.json({ message: 'Member updated' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// ---------- bulk import of students (rows are read from Excel in the browser) ----------
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_IMPORT_ROWS = 20; // keep each request short (password hashing is slow on serverless)
const defaultPassword = () => process.env.DEFAULT_STUDENT_PASSWORD || 'Pass@1234';
const norm = (v, max = 100) => String(v ?? '').trim().slice(0, max);
const rollKey = (division, roll) => `${division.toLowerCase()}|${roll.toLowerCase()}`;

// POST /api/cohorts/:id/import   body: { rows: [{ row, name, email, enrollmentNo, program, semester, division, rollNumber, phone, password }] }
exports.importStudents = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
    const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
    if (!rows.length) return res.status(400).json({ message: 'No rows to import' });
    if (rows.length > MAX_IMPORT_ROWS) {
      return res.status(400).json({ message: `Send at most ${MAX_IMPORT_ROWS} rows per request` });
    }

    const cohort = await Cohort.findById(req.params.id);
    if (!cohort) return badId(res);

    // roll numbers already used by active students: "division|roll" -> userId
    const taken = new Map();
    for (const m of cohort.members) {
      if (m.role === 'student' && m.status !== 'withdrawn' && m.rollNumber) {
        taken.set(rollKey(m.division || '', m.rollNumber), String(m.user));
      }
    }

    const results = [];
    let changed = false;

    for (const raw of rows) {
      const row = Number(raw?.row) || 0;
      const email = norm(raw?.email, 200).toLowerCase();
      const fail = (message) => results.push({ row, email, status: 'error', message });

      try {
        const name = norm(raw.name, 120);
        const enrollmentNo = norm(raw.enrollmentNo, 40);
        const program = norm(raw.program, 40) || cohort.program || '';
        const semester = norm(raw.semester, 20) || cohort.semester || '';
        const division = norm(raw.division, 20);
        const rollNumber = norm(raw.rollNumber, 20);
        const phone = norm(raw.phone, 20);
        const password = norm(raw.password, 100);

        if (!name) { fail('Name is required'); continue; }
        if (!EMAIL_RX.test(email)) { fail('Email is missing or not valid'); continue; }
        if (password && password.length < 6) { fail('Password must be at least 6 characters'); continue; }

        let user = await User.findOne({ email });
        if (user) {
          if (user.role !== 'student') { fail(`This email belongs to a ${user.role} account`); continue; }
          if (user.isActive === false) { fail('This student account is disabled'); continue; }
        }

        // enrollment number must belong to one student only
        if (enrollmentNo && (!user || !user.enrollmentNo)) {
          const clash = await User.findOne({ enrollmentNo }).select('email');
          if (clash && (!user || String(clash._id) !== String(user._id))) {
            fail(`Enrollment no already used by ${clash.email}`);
            continue;
          }
        }

        // roll number must be free in this division
        const key = rollNumber ? rollKey(division, rollNumber) : '';
        if (key && taken.has(key) && taken.get(key) !== String(user?._id)) {
          fail(`Roll ${rollNumber}${division ? ` in division ${division}` : ''} is already taken`);
          continue;
        }

        let isNew = false;
        if (!user) {
          user = await User.create({
            name,
            email,
            password: password || defaultPassword(),
            role: 'student',
            enrollmentNo,
            program,
            phone,
          });
          isNew = true;
        } else {
          // existing account: fill blanks only, never overwrite
          let touched = false;
          if (!user.enrollmentNo && enrollmentNo) { user.enrollmentNo = enrollmentNo; touched = true; }
          if (!user.program && program) { user.program = program; touched = true; }
          if (!user.phone && phone) { user.phone = phone; touched = true; }
          if (touched) await user.save();
        }

        const member = cohort.members.find((m) => String(m.user) === String(user._id));
        if (member) {
          member.semester = semester || member.semester;
          member.division = division || member.division;
          member.rollNumber = rollNumber || member.rollNumber;
          if (member.status === 'withdrawn') {
            member.status = 'active';
            member.statusAt = new Date();
            member.statusNote = '';
          }
          results.push({ row, email, status: 'updated', message: 'Already in this cohort, details updated' });
        } else {
          cohort.members.push({ user: user._id, role: 'student', semester, division, rollNumber });
          results.push({
            row,
            email,
            status: isNew ? 'created' : 'added',
            message: isNew ? 'Account created and added' : 'Existing account added',
          });
        }
        if (key) taken.set(key, String(user._id));
        changed = true;
      } catch (err) {
        fail(err.code === 11000 ? 'Email already exists' : err.message);
      }
    }

    if (changed) await cohort.save();
    res.json({ results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/cohorts/:id/copy-members   (admin)
// copies members of another cohort INTO this one (semester rollover)
// body: { sourceId, students = true, staff = false, keepDivision = true, keepRoll = false }
exports.copyMembers = async (req, res) => {
  try {
    const { sourceId } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(sourceId)) return badId(res);
    if (String(sourceId) === req.params.id) {
      return res.status(400).json({ message: 'Pick a different cohort to copy from' });
    }

    const [target, source] = await Promise.all([
      Cohort.findById(req.params.id),
      Cohort.findById(sourceId),
    ]);
    if (!target || !source) return badId(res);

    const wantStudents = req.body.students !== false;
    const wantStaff = req.body.staff === true;
    const keepDivision = req.body.keepDivision !== false;
    const keepRoll = req.body.keepRoll === true;

    // withdrawn students are history only, never copied
    const picked = source.members.filter((m) =>
      m.role === 'student' ? wantStudents && m.status !== 'withdrawn' : wantStaff
    );
    const users = await User.find({ _id: { $in: picked.map((m) => m.user) } })
      .select('name isActive')
      .lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    const existing = new Set(target.members.map((m) => String(m.user)));
    const taken = new Set(
      target.members
        .filter((m) => m.role === 'student' && m.status !== 'withdrawn' && m.rollNumber)
        .map((m) => rollKey(m.division || '', m.rollNumber))
    );

    let students = 0;
    let staff = 0;
    const skipped = [];

    for (const m of picked) {
      const u = byId.get(String(m.user));
      const name = u?.name || 'Unknown user';
      if (!u || u.isActive === false) {
        skipped.push({ name, reason: 'Account is disabled' });
        continue;
      }
      if (existing.has(String(m.user))) {
        skipped.push({ name, reason: 'Already in this cohort' });
        continue;
      }

      if (m.role === 'student') {
        const division = keepDivision ? m.division || '' : '';
        let rollNumber = keepRoll ? m.rollNumber || '' : '';
        if (rollNumber) {
          const key = rollKey(division, rollNumber);
          if (taken.has(key)) rollNumber = ''; // clash: copy the student, leave roll blank
          else taken.add(key);
        }
        target.members.push({
          user: m.user,
          role: 'student',
          semester: target.semester || '',
          division,
          rollNumber,
        });
        students++;
      } else {
        if (!target.staffRoles.includes(m.role)) {
          skipped.push({ name, reason: `${m.role} is not enabled in this cohort` });
          continue;
        }
        target.members.push({ user: m.user, role: m.role });
        staff++;
      }
    }

    if (students + staff) await target.save();
    res.json({ students, staff, skipped });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};